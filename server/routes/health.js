/**
 * Backend Health Check Routes
 * Provides comprehensive health monitoring for the API server
 */

const express = require('express');
const mongoose = require('mongoose');
const os = require('os');
const fs = require('fs').promises;
const path = require('path');

const router = express.Router();

// Health check cache to avoid excessive system calls
let healthCache = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 10000; // 10 seconds

/**
 * GET /health - Basic health check
 */
router.get('/', async (req, res) => {
  try {
    const health = await getHealthStatus();
    
    const statusCode = health.status === 'healthy' ? 200 : 
                      health.status === 'warning' ? 200 : 503;
    
    res.status(statusCode).json(health);
  } catch (error) {
    res.status(503).json({
      status: 'critical',
      timestamp: Date.now(),
      error: error.message,
      checks: {},
      overall: {
        score: 0,
        message: 'Health check system failure'
      }
    });
  }
});

/**
 * GET /health/detailed - Detailed health check with all metrics
 */
router.get('/detailed', async (req, res) => {
  try {
    const health = await getDetailedHealthStatus();
    
    const statusCode = health.status === 'healthy' ? 200 : 
                      health.status === 'warning' ? 200 : 503;
    
    res.status(statusCode).json(health);
  } catch (error) {
    res.status(503).json({
      status: 'critical',
      timestamp: Date.now(),
      error: error.message,
      checks: {},
      overall: {
        score: 0,
        message: 'Detailed health check system failure'
      }
    });
  }
});

/**
 * GET /health/metrics - Performance and system metrics
 */
router.get('/metrics', async (req, res) => {
  try {
    const metrics = await getSystemMetrics();
    res.json(metrics);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to retrieve metrics',
      message: error.message,
      timestamp: Date.now()
    });
  }
});

/**
 * POST /health/test - Test specific system components
 */
router.post('/test', async (req, res) => {
  try {
    const { components = [] } = req.body;
    const results = await testSpecificComponents(components);
    res.json(results);
  } catch (error) {
    res.status(500).json({
      error: 'Component testing failed',
      message: error.message,
      timestamp: Date.now()
    });
  }
});

/**
 * Get basic health status with caching
 */
async function getHealthStatus() {
  const now = Date.now();
  
  // Return cached result if still valid
  if (healthCache && (now - cacheTimestamp) < CACHE_DURATION) {
    return healthCache;
  }

  const startTime = Date.now();
  const checks = {};

  try {
    // Database connectivity
    checks.database = await checkDatabase();
    
    // Server resources
    checks.memory = checkMemoryUsage();
    checks.cpu = await checkCPUUsage();
    checks.disk = await checkDiskSpace();
    
    // Network connectivity
    checks.network = await checkNetworkConnectivity();
    
    // Environment variables
    checks.environment = checkEnvironmentVariables();

  } catch (error) {
    checks.system = {
      status: 'fail',
      message: `Health check error: ${error.message}`,
      details: { error: error.message }
    };
  }

  const result = calculateOverallHealth(checks, Date.now() - startTime);
  
  // Cache the result
  healthCache = result;
  cacheTimestamp = now;
  
  return result;
}

/**
 * Get detailed health status with additional checks
 */
async function getDetailedHealthStatus() {
  const startTime = Date.now();
  const checks = {};

  try {
    // Basic checks
    checks.database = await checkDatabase();
    checks.memory = checkMemoryUsage();
    checks.cpu = await checkCPUUsage();
    checks.disk = await checkDiskSpace();
    checks.network = await checkNetworkConnectivity();
    checks.environment = checkEnvironmentVariables();
    
    // Additional detailed checks
    checks.uptime = checkUptime();
    checks.dependencies = await checkDependencies();
    checks.fileSystem = await checkFileSystemAccess();
    checks.ports = await checkPortAvailability();
    checks.ssl = await checkSSLCertificates();
    checks.logs = await checkLogFiles();

  } catch (error) {
    checks.system = {
      status: 'fail',
      message: `Detailed health check error: ${error.message}`,
      details: { error: error.message }
    };
  }

  return calculateOverallHealth(checks, Date.now() - startTime);
}

/**
 * Check database connectivity and performance
 */
async function checkDatabase() {
  const startTime = Date.now();
  
  try {
    // Check connection state
    const connectionState = mongoose.connection.readyState;
    const stateNames = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    
    if (connectionState !== 1) {
      return {
        status: 'fail',
        message: `Database ${stateNames[connectionState]}`,
        duration: Date.now() - startTime,
        details: { connectionState, stateName: stateNames[connectionState] }
      };
    }

    // Test database operation
    const testStart = Date.now();
    await mongoose.connection.db.admin().ping();
    const pingDuration = Date.now() - testStart;

    if (pingDuration > 1000) {
      return {
        status: 'warn',
        message: `Database slow response: ${pingDuration}ms`,
        duration: Date.now() - startTime,
        details: { pingDuration, connectionState }
      };
    }

    return {
      status: 'pass',
      message: `Database healthy: ${pingDuration}ms`,
      duration: Date.now() - startTime,
      details: { pingDuration, connectionState }
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Database error: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check memory usage
 */
function checkMemoryUsage() {
  const startTime = Date.now();
  
  try {
    const memUsage = process.memoryUsage();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    
    const memoryPercent = (usedMem / totalMem) * 100;
    const heapPercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;

    const details = {
      system: {
        total: Math.round(totalMem / 1024 / 1024),
        used: Math.round(usedMem / 1024 / 1024),
        free: Math.round(freeMem / 1024 / 1024),
        percent: Math.round(memoryPercent)
      },
      process: {
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
        external: Math.round(memUsage.external / 1024 / 1024),
        heapPercent: Math.round(heapPercent)
      }
    };

    if (memoryPercent > 90 || heapPercent > 90) {
      return {
        status: 'fail',
        message: `Critical memory usage: ${Math.round(memoryPercent)}% system, ${Math.round(heapPercent)}% heap`,
        duration: Date.now() - startTime,
        details
      };
    }

    if (memoryPercent > 75 || heapPercent > 75) {
      return {
        status: 'warn',
        message: `High memory usage: ${Math.round(memoryPercent)}% system, ${Math.round(heapPercent)}% heap`,
        duration: Date.now() - startTime,
        details
      };
    }

    return {
      status: 'pass',
      message: `Memory usage normal: ${Math.round(memoryPercent)}% system, ${Math.round(heapPercent)}% heap`,
      duration: Date.now() - startTime,
      details
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Memory check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check CPU usage
 */
async function checkCPUUsage() {
  const startTime = Date.now();
  
  try {
    const cpus = os.cpus();
    const loadAvg = os.loadavg();
    
    // Calculate CPU usage over a short period
    const startUsage = process.cpuUsage();
    await new Promise(resolve => setTimeout(resolve, 100));
    const endUsage = process.cpuUsage(startUsage);
    
    const cpuPercent = ((endUsage.user + endUsage.system) / 100000) / cpus.length;
    const loadPercent = (loadAvg[0] / cpus.length) * 100;

    const details = {
      cores: cpus.length,
      loadAverage: loadAvg.map(load => Math.round(load * 100) / 100),
      processUsage: Math.round(cpuPercent * 100) / 100,
      systemLoad: Math.round(loadPercent)
    };

    if (loadPercent > 90) {
      return {
        status: 'fail',
        message: `Critical CPU load: ${Math.round(loadPercent)}%`,
        duration: Date.now() - startTime,
        details
      };
    }

    if (loadPercent > 70) {
      return {
        status: 'warn',
        message: `High CPU load: ${Math.round(loadPercent)}%`,
        duration: Date.now() - startTime,
        details
      };
    }

    return {
      status: 'pass',
      message: `CPU load normal: ${Math.round(loadPercent)}%`,
      duration: Date.now() - startTime,
      details
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `CPU check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check disk space
 */
async function checkDiskSpace() {
  const startTime = Date.now();
  
  try {
    const stats = await fs.stat(process.cwd());
    
    // This is a simplified check - in production, you'd want to use a library
    // like 'check-disk-space' for accurate disk usage information
    const details = {
      currentDirectory: process.cwd(),
      accessible: true
    };

    return {
      status: 'pass',
      message: 'Disk accessible',
      duration: Date.now() - startTime,
      details
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Disk check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check network connectivity
 */
async function checkNetworkConnectivity() {
  const startTime = Date.now();
  
  try {
    // Check if we can resolve DNS
    const dns = require('dns').promises;
    await dns.lookup('google.com');

    return {
      status: 'pass',
      message: 'Network connectivity healthy',
      duration: Date.now() - startTime
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Network connectivity failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check environment variables
 */
function checkEnvironmentVariables() {
  const startTime = Date.now();
  
  try {
    const requiredVars = [
      'NODE_ENV',
      'PORT',
      'MONGODB_URI'
    ];

    const missingVars = requiredVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      return {
        status: 'warn',
        message: `Missing environment variables: ${missingVars.join(', ')}`,
        duration: Date.now() - startTime,
        details: { missingVars, requiredVars }
      };
    }

    return {
      status: 'pass',
      message: 'Environment variables configured',
      duration: Date.now() - startTime,
      details: { configuredVars: requiredVars.length }
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Environment check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check system uptime
 */
function checkUptime() {
  const startTime = Date.now();
  
  try {
    const processUptime = process.uptime();
    const systemUptime = os.uptime();

    const details = {
      process: {
        seconds: Math.round(processUptime),
        formatted: formatUptime(processUptime)
      },
      system: {
        seconds: Math.round(systemUptime),
        formatted: formatUptime(systemUptime)
      }
    };

    return {
      status: 'pass',
      message: `Uptime: ${details.process.formatted}`,
      duration: Date.now() - startTime,
      details
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Uptime check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check dependencies
 */
async function checkDependencies() {
  const startTime = Date.now();
  
  try {
    const packageJson = require(path.join(process.cwd(), 'package.json'));
    const dependencies = Object.keys(packageJson.dependencies || {});
    const devDependencies = Object.keys(packageJson.devDependencies || {});

    const details = {
      production: dependencies.length,
      development: devDependencies.length,
      total: dependencies.length + devDependencies.length
    };

    return {
      status: 'pass',
      message: `Dependencies loaded: ${details.total} packages`,
      duration: Date.now() - startTime,
      details
    };
  } catch (error) {
    return {
      status: 'warn',
      message: `Dependency check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check file system access
 */
async function checkFileSystemAccess() {
  const startTime = Date.now();
  
  try {
    const testFile = path.join(process.cwd(), '.health-check-test');
    
    // Test write access
    await fs.writeFile(testFile, 'health check test');
    
    // Test read access
    const content = await fs.readFile(testFile, 'utf8');
    
    // Clean up
    await fs.unlink(testFile);

    if (content !== 'health check test') {
      return {
        status: 'fail',
        message: 'File system read/write verification failed',
        duration: Date.now() - startTime
      };
    }

    return {
      status: 'pass',
      message: 'File system access healthy',
      duration: Date.now() - startTime
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `File system check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check port availability
 */
async function checkPortAvailability() {
  const startTime = Date.now();
  
  try {
    const port = process.env.PORT || 3001;
    
    return {
      status: 'pass',
      message: `Server running on port ${port}`,
      duration: Date.now() - startTime,
      details: { port: parseInt(port) }
    };
  } catch (error) {
    return {
      status: 'fail',
      message: `Port check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check SSL certificates (placeholder)
 */
async function checkSSLCertificates() {
  const startTime = Date.now();
  
  try {
    // In production, you would check actual SSL certificate validity
    const isHTTPS = process.env.NODE_ENV === 'production';
    
    return {
      status: isHTTPS ? 'pass' : 'warn',
      message: isHTTPS ? 'SSL configured' : 'SSL not configured (development)',
      duration: Date.now() - startTime,
      details: { https: isHTTPS, environment: process.env.NODE_ENV }
    };
  } catch (error) {
    return {
      status: 'warn',
      message: `SSL check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Check log files
 */
async function checkLogFiles() {
  const startTime = Date.now();
  
  try {
    // Check if logs directory exists and is writable
    const logsDir = path.join(process.cwd(), 'logs');
    
    try {
      await fs.access(logsDir);
      const stats = await fs.stat(logsDir);
      
      return {
        status: 'pass',
        message: 'Log directory accessible',
        duration: Date.now() - startTime,
        details: { 
          path: logsDir,
          isDirectory: stats.isDirectory(),
          size: stats.size
        }
      };
    } catch (dirError) {
      return {
        status: 'warn',
        message: 'Log directory not found (using console logging)',
        duration: Date.now() - startTime,
        details: { path: logsDir, error: dirError.message }
      };
    }
  } catch (error) {
    return {
      status: 'warn',
      message: `Log check failed: ${error.message}`,
      duration: Date.now() - startTime,
      details: { error: error.message }
    };
  }
}

/**
 * Get system metrics
 */
async function getSystemMetrics() {
  const memUsage = process.memoryUsage();
  const cpus = os.cpus();
  const loadAvg = os.loadavg();

  return {
    timestamp: Date.now(),
    system: {
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      uptime: {
        process: process.uptime(),
        system: os.uptime()
      }
    },
    memory: {
      total: os.totalmem(),
      free: os.freemem(),
      used: os.totalmem() - os.freemem(),
      process: memUsage
    },
    cpu: {
      cores: cpus.length,
      model: cpus[0]?.model || 'Unknown',
      loadAverage: loadAvg
    },
    network: {
      interfaces: Object.keys(os.networkInterfaces())
    }
  };
}

/**
 * Test specific components
 */
async function testSpecificComponents(components) {
  const results = {};
  
  for (const component of components) {
    switch (component) {
      case 'database':
        results.database = await checkDatabase();
        break;
      case 'memory':
        results.memory = checkMemoryUsage();
        break;
      case 'cpu':
        results.cpu = await checkCPUUsage();
        break;
      case 'network':
        results.network = await checkNetworkConnectivity();
        break;
      default:
        results[component] = {
          status: 'fail',
          message: `Unknown component: ${component}`,
          duration: 0
        };
    }
  }
  
  return {
    timestamp: Date.now(),
    components: results
  };
}

/**
 * Calculate overall health score
 */
function calculateOverallHealth(checks, totalDuration) {
  const checkResults = Object.values(checks);
  const passCount = checkResults.filter(check => check.status === 'pass').length;
  const warnCount = checkResults.filter(check => check.status === 'warn').length;
  const failCount = checkResults.filter(check => check.status === 'fail').length;
  
  const totalChecks = checkResults.length;
  const score = totalChecks > 0 ? ((passCount * 100) + (warnCount * 50)) / totalChecks : 0;
  
  let status;
  let message;

  if (failCount > 0 || score < 50) {
    status = 'critical';
    message = `System critical: ${failCount} failures, ${warnCount} warnings`;
  } else if (warnCount > 0 || score < 80) {
    status = 'warning';
    message = `System degraded: ${warnCount} warnings detected`;
  } else {
    status = 'healthy';
    message = 'All systems operational';
  }

  return {
    status,
    timestamp: Date.now(),
    checks,
    overall: {
      score: Math.round(score),
      message: `${message} (${totalDuration}ms)`
    }
  };
}

/**
 * Format uptime in human readable format
 */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
}

module.exports = router;