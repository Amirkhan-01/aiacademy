/**
 * Error Tracking Routes
 * Backend API endpoints for error tracking and logging
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const router = express.Router();

// Error Log Schema
const errorLogSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  timestamp: { type: Date, required: true, default: Date.now },
  type: { type: String, enum: ['error', 'warning', 'info'], required: true },
  message: { type: String, required: true },
  stack: { type: String },
  url: { type: String, required: true },
  userAgent: { type: String, required: true },
  userId: { type: String },
  sessionId: { type: String, required: true },
  context: { type: mongoose.Schema.Types.Mixed },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  tags: [{ type: String }],
  fingerprint: { type: String },
  environment: { type: String, required: true },
  release: { type: String },
  resolved: { type: Boolean, default: false },
  resolvedAt: { type: Date },
  resolvedBy: { type: String },
  notes: { type: String },
}, {
  timestamps: true,
  collection: 'error_logs'
});

// Indexes for performance
errorLogSchema.index({ timestamp: -1 });
errorLogSchema.index({ fingerprint: 1 });
errorLogSchema.index({ severity: 1 });
errorLogSchema.index({ type: 1 });
errorLogSchema.index({ environment: 1 });
errorLogSchema.index({ userId: 1 });
errorLogSchema.index({ sessionId: 1 });

const ErrorLog = mongoose.model('ErrorLog', errorLogSchema);

// Rate limiting for error reporting
const errorReportLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 error reports per windowMs
  message: 'Too many error reports from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Validation middleware
const validateErrorLog = [
  body('id').isString().notEmpty().withMessage('ID is required'),
  body('type').isIn(['error', 'warning', 'info']).withMessage('Invalid type'),
  body('message').isString().notEmpty().withMessage('Message is required'),
  body('url').isURL().withMessage('Valid URL is required'),
  body('userAgent').isString().notEmpty().withMessage('User agent is required'),
  body('sessionId').isString().notEmpty().withMessage('Session ID is required'),
  body('severity').isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity'),
  body('environment').isString().notEmpty().withMessage('Environment is required'),
];

/**
 * POST /api/errors
 * Report a new error
 */
router.post('/', errorReportLimit, validateErrorLog, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const {
      id,
      timestamp,
      type,
      message,
      stack,
      url,
      userAgent,
      userId,
      sessionId,
      context,
      severity,
      tags,
      fingerprint,
      environment,
      release,
    } = req.body;

    // Check for duplicate error (same fingerprint within last hour)
    if (fingerprint) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const existingError = await ErrorLog.findOne({
        fingerprint,
        timestamp: { $gte: oneHourAgo },
      });

      if (existingError) {
        // Update existing error with new occurrence
        existingError.timestamp = new Date(timestamp || Date.now());
        await existingError.save();
        
        return res.status(200).json({
          message: 'Error updated',
          id: existingError.id,
          deduplicated: true,
        });
      }
    }

    // Create new error log
    const errorLog = new ErrorLog({
      id,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      type,
      message,
      stack,
      url,
      userAgent,
      userId,
      sessionId,
      context,
      severity,
      tags,
      fingerprint,
      environment,
      release,
    });

    await errorLog.save();

    // Send alerts for critical errors
    if (severity === 'critical') {
      await sendCriticalErrorAlert(errorLog);
    }

    res.status(201).json({
      message: 'Error logged successfully',
      id: errorLog.id,
    });

  } catch (error) {
    console.error('Error logging failed:', error);
    res.status(500).json({
      error: 'Failed to log error',
      message: error.message,
    });
  }
});

/**
 * GET /api/errors
 * Get error logs with filtering and pagination
 */
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      type,
      severity,
      environment,
      userId,
      sessionId,
      resolved,
      startDate,
      endDate,
      search,
    } = req.query;

    // Build filter query
    const filter = {};
    
    if (type) filter.type = type;
    if (severity) filter.severity = severity;
    if (environment) filter.environment = environment;
    if (userId) filter.userId = userId;
    if (sessionId) filter.sessionId = sessionId;
    if (resolved !== undefined) filter.resolved = resolved === 'true';
    
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }
    
    if (search) {
      filter.$or = [
        { message: { $regex: search, $options: 'i' } },
        { stack: { $regex: search, $options: 'i' } },
      ];
    }

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      ErrorLog.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      ErrorLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });

  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({
      error: 'Failed to fetch error logs',
      message: error.message,
    });
  }
});

/**
 * GET /api/errors/metrics
 * Get error metrics and analytics
 */
router.get('/metrics', async (req, res) => {
  try {
    const { timeRange = '24h', environment } = req.query;
    
    // Calculate time range
    const timeRanges = {
      '1h': 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    };
    
    const range = timeRanges[timeRange] || timeRanges['24h'];
    const startTime = new Date(Date.now() - range);
    
    const filter = { timestamp: { $gte: startTime } };
    if (environment) filter.environment = environment;

    // Aggregate metrics
    const [
      totalErrors,
      errorsByType,
      errorsBySeverity,
      errorsByHour,
      topErrors,
      recentErrors,
    ] = await Promise.all([
      // Total errors
      ErrorLog.countDocuments(filter),
      
      // Errors by type
      ErrorLog.aggregate([
        { $match: filter },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      
      // Errors by severity
      ErrorLog.aggregate([
        { $match: filter },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      
      // Errors by hour
      ErrorLog.aggregate([
        { $match: filter },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d %H:00',
                date: '$timestamp',
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      
      // Top errors by fingerprint
      ErrorLog.aggregate([
        { $match: filter },
        { $group: { _id: '$fingerprint', count: { $sum: 1 }, lastSeen: { $max: '$timestamp' }, message: { $first: '$message' } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      
      // Recent errors
      ErrorLog.find(filter)
        .sort({ timestamp: -1 })
        .limit(20)
        .lean(),
    ]);

    // Calculate error rate
    const hours = range / (60 * 60 * 1000);
    const errorRate = totalErrors / hours;

    res.json({
      timeRange,
      totalErrors,
      errorRate: Math.round(errorRate * 100) / 100,
      errorsByType: errorsByType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      errorsBySeverity: errorsBySeverity.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      errorsByHour: errorsByHour.map(item => ({
        hour: item._id,
        count: item.count,
      })),
      topErrors: topErrors.map(item => ({
        fingerprint: item._id,
        message: item.message,
        count: item.count,
        lastSeen: item.lastSeen,
      })),
      recentErrors,
    });

  } catch (error) {
    console.error('Error fetching metrics:', error);
    res.status(500).json({
      error: 'Failed to fetch error metrics',
      message: error.message,
    });
  }
});

/**
 * GET /api/errors/:id
 * Get specific error log
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const errorLog = await ErrorLog.findOne({ id }).lean();
    
    if (!errorLog) {
      return res.status(404).json({
        error: 'Error log not found',
      });
    }

    res.json(errorLog);

  } catch (error) {
    console.error('Error fetching log:', error);
    res.status(500).json({
      error: 'Failed to fetch error log',
      message: error.message,
    });
  }
});

/**
 * PATCH /api/errors/:id/resolve
 * Mark error as resolved
 */
router.patch('/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    const { notes, resolvedBy } = req.body;
    
    const errorLog = await ErrorLog.findOne({ id });
    
    if (!errorLog) {
      return res.status(404).json({
        error: 'Error log not found',
      });
    }

    errorLog.resolved = true;
    errorLog.resolvedAt = new Date();
    errorLog.resolvedBy = resolvedBy;
    errorLog.notes = notes;
    
    await errorLog.save();

    res.json({
      message: 'Error marked as resolved',
      errorLog,
    });

  } catch (error) {
    console.error('Error resolving log:', error);
    res.status(500).json({
      error: 'Failed to resolve error log',
      message: error.message,
    });
  }
});

/**
 * DELETE /api/errors
 * Bulk delete error logs
 */
router.delete('/', async (req, res) => {
  try {
    const { ids, olderThan, environment, type, severity } = req.body;
    
    let filter = {};
    
    if (ids && Array.isArray(ids)) {
      filter.id = { $in: ids };
    } else {
      if (olderThan) {
        filter.timestamp = { $lt: new Date(olderThan) };
      }
      if (environment) filter.environment = environment;
      if (type) filter.type = type;
      if (severity) filter.severity = severity;
    }
    
    const result = await ErrorLog.deleteMany(filter);
    
    res.json({
      message: 'Error logs deleted successfully',
      deletedCount: result.deletedCount,
    });

  } catch (error) {
    console.error('Error deleting logs:', error);
    res.status(500).json({
      error: 'Failed to delete error logs',
      message: error.message,
    });
  }
});

/**
 * GET /api/errors/export
 * Export error logs
 */
router.get('/export', async (req, res) => {
  try {
    const { format = 'json', ...filters } = req.query;
    
    // Build filter
    const filter = {};
    if (filters.type) filter.type = filters.type;
    if (filters.severity) filter.severity = filters.severity;
    if (filters.environment) filter.environment = filters.environment;
    if (filters.startDate || filters.endDate) {
      filter.timestamp = {};
      if (filters.startDate) filter.timestamp.$gte = new Date(filters.startDate);
      if (filters.endDate) filter.timestamp.$lte = new Date(filters.endDate);
    }
    
    const logs = await ErrorLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(10000) // Limit export size
      .lean();
    
    if (format === 'csv') {
      const csv = convertToCSV(logs);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=error-logs.csv');
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=error-logs.json');
      res.json({
        exportDate: new Date().toISOString(),
        totalLogs: logs.length,
        filters,
        logs,
      });
    }

  } catch (error) {
    console.error('Error exporting logs:', error);
    res.status(500).json({
      error: 'Failed to export error logs',
      message: error.message,
    });
  }
});

/**
 * Send critical error alert
 */
async function sendCriticalErrorAlert(errorLog) {
  try {
    // Here you would integrate with your alerting system
    // Examples: Slack, email, PagerDuty, etc.
    console.log('CRITICAL ERROR ALERT:', {
      message: errorLog.message,
      environment: errorLog.environment,
      timestamp: errorLog.timestamp,
      url: errorLog.url,
    });
    
    // Example: Send to webhook
    if (process.env.ALERT_WEBHOOK_URL) {
      await fetch(process.env.ALERT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `🚨 Critical Error in ${errorLog.environment}`,
          attachments: [{
            color: 'danger',
            fields: [
              { title: 'Message', value: errorLog.message, short: false },
              { title: 'URL', value: errorLog.url, short: true },
              { title: 'Time', value: errorLog.timestamp, short: true },
            ],
          }],
        }),
      });
    }
  } catch (error) {
    console.error('Failed to send critical error alert:', error);
  }
}

/**
 * Convert logs to CSV format
 */
function convertToCSV(logs) {
  const headers = [
    'ID', 'Timestamp', 'Type', 'Severity', 'Message', 'URL', 
    'Environment', 'User ID', 'Session ID', 'Tags'
  ];
  
  const rows = logs.map(log => [
    log.id,
    log.timestamp,
    log.type,
    log.severity,
    `"${log.message.replace(/"/g, '""')}"`,
    log.url,
    log.environment,
    log.userId || '',
    log.sessionId,
    (log.tags || []).join(';'),
  ]);
  
  return [headers, ...rows].map(row => row.join(',')).join('\n');
}

module.exports = router;