/**
 * Error Tracking Service
 * Comprehensive error tracking and logging system for frontend
 */

interface ErrorLog {
  id: string;
  timestamp: number;
  type: 'error' | 'warning' | 'info';
  message: string;
  stack?: string;
  url: string;
  userAgent: string;
  userId?: string;
  sessionId: string;
  context?: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  tags?: string[];
  fingerprint?: string;
}

interface ErrorMetrics {
  totalErrors: number;
  errorRate: number;
  topErrors: Array<{
    message: string;
    count: number;
    lastSeen: number;
  }>;
  errorsByType: Record<string, number>;
  errorsByPage: Record<string, number>;
  recentErrors: ErrorLog[];
}

interface ErrorTrackingConfig {
  maxLogs: number;
  enableConsoleCapture: boolean;
  enableUnhandledRejection: boolean;
  enableResourceErrors: boolean;
  apiEndpoint?: string;
  apiKey?: string;
  environment: string;
  release?: string;
  userId?: string;
  enableLocalStorage: boolean;
  enableRemoteLogging: boolean;
  samplingRate: number;
  tags?: string[];
}

class ErrorTrackingService {
  private config: ErrorTrackingConfig;
  private logs: ErrorLog[] = [];
  private sessionId: string;
  private listeners: Array<(error: ErrorLog) => void> = [];
  private originalConsoleError: typeof console.error;
  private originalConsoleWarn: typeof console.warn;
  private isInitialized = false;

  constructor(config: Partial<ErrorTrackingConfig> = {}) {
    this.config = {
      maxLogs: 1000,
      enableConsoleCapture: true,
      enableUnhandledRejection: true,
      enableResourceErrors: true,
      environment: process.env.NODE_ENV || 'development',
      enableLocalStorage: true,
      enableRemoteLogging: true,
      samplingRate: 1.0,
      ...config,
    };

    this.sessionId = this.generateSessionId();
    this.originalConsoleError = console.error;
    this.originalConsoleWarn = console.warn;
  }

  /**
   * Initialize error tracking
   */
  public init(): void {
    if (this.isInitialized) {
      return;
    }

    this.loadStoredLogs();
    this.setupGlobalErrorHandlers();
    this.setupConsoleCapture();
    this.setupUnhandledRejectionHandler();
    this.setupResourceErrorHandler();
    this.isInitialized = true;

    this.logInfo('Error tracking initialized', {
      sessionId: this.sessionId,
      config: this.config,
    });
  }

  /**
   * Log an error
   */
  public logError(
    error: Error | string,
    context?: Record<string, any>,
    tags?: string[]
  ): void {
    const errorLog = this.createErrorLog(
      'error',
      typeof error === 'string' ? error : error.message,
      typeof error === 'object' ? error.stack : undefined,
      'high',
      context,
      tags
    );

    this.addLog(errorLog);
  }

  /**
   * Log a warning
   */
  public logWarning(
    message: string,
    context?: Record<string, any>,
    tags?: string[]
  ): void {
    const errorLog = this.createErrorLog(
      'warning',
      message,
      undefined,
      'medium',
      context,
      tags
    );

    this.addLog(errorLog);
  }

  /**
   * Log info message
   */
  public logInfo(
    message: string,
    context?: Record<string, any>,
    tags?: string[]
  ): void {
    const errorLog = this.createErrorLog(
      'info',
      message,
      undefined,
      'low',
      context,
      tags
    );

    this.addLog(errorLog);
  }

  /**
   * Log API error
   */
  public logApiError(
    endpoint: string,
    status: number,
    response?: any,
    context?: Record<string, any>
  ): void {
    const message = `API Error: ${endpoint} (${status})`;
    const errorContext = {
      endpoint,
      status,
      response,
      ...context,
    };

    const severity = status >= 500 ? 'critical' : status >= 400 ? 'high' : 'medium';
    
    const errorLog = this.createErrorLog(
      'error',
      message,
      undefined,
      severity,
      errorContext,
      ['api', 'network']
    );

    this.addLog(errorLog);
  }

  /**
   * Log performance issue
   */
  public logPerformanceIssue(
    metric: string,
    value: number,
    threshold: number,
    context?: Record<string, any>
  ): void {
    const message = `Performance Issue: ${metric} (${value}ms > ${threshold}ms)`;
    const performanceContext = {
      metric,
      value,
      threshold,
      ...context,
    };

    const severity = value > threshold * 2 ? 'high' : 'medium';
    
    const errorLog = this.createErrorLog(
      'warning',
      message,
      undefined,
      severity,
      performanceContext,
      ['performance']
    );

    this.addLog(errorLog);
  }

  /**
   * Log user action error
   */
  public logUserActionError(
    action: string,
    error: Error | string,
    context?: Record<string, any>
  ): void {
    const message = `User Action Error: ${action} - ${typeof error === 'string' ? error : error.message}`;
    const actionContext = {
      action,
      error: typeof error === 'string' ? error : error.message,
      stack: typeof error === 'object' ? error.stack : undefined,
      ...context,
    };

    const errorLog = this.createErrorLog(
      'error',
      message,
      typeof error === 'object' ? error.stack : undefined,
      'medium',
      actionContext,
      ['user-action']
    );

    this.addLog(errorLog);
  }

  /**
   * Get error metrics
   */
  public getMetrics(): ErrorMetrics {
    const now = Date.now();
    const last24Hours = now - 24 * 60 * 60 * 1000;
    const recentLogs = this.logs.filter(log => log.timestamp > last24Hours);

    // Calculate error rate (errors per hour)
    const errorLogs = recentLogs.filter(log => log.type === 'error');
    const errorRate = errorLogs.length / 24;

    // Top errors by frequency
    const errorCounts = new Map<string, { count: number; lastSeen: number }>();
    errorLogs.forEach(log => {
      const key = log.fingerprint || log.message;
      const existing = errorCounts.get(key);
      if (existing) {
        existing.count++;
        existing.lastSeen = Math.max(existing.lastSeen, log.timestamp);
      } else {
        errorCounts.set(key, { count: 1, lastSeen: log.timestamp });
      }
    });

    const topErrors = Array.from(errorCounts.entries())
      .map(([message, data]) => ({ message, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Errors by type
    const errorsByType: Record<string, number> = {};
    recentLogs.forEach(log => {
      errorsByType[log.type] = (errorsByType[log.type] || 0) + 1;
    });

    // Errors by page
    const errorsByPage: Record<string, number> = {};
    recentLogs.forEach(log => {
      const page = new URL(log.url).pathname;
      errorsByPage[page] = (errorsByPage[page] || 0) + 1;
    });

    return {
      totalErrors: this.logs.length,
      errorRate,
      topErrors,
      errorsByType,
      errorsByPage,
      recentErrors: recentLogs.slice(-50),
    };
  }

  /**
   * Get all logs
   */
  public getLogs(): ErrorLog[] {
    return [...this.logs];
  }

  /**
   * Get logs by type
   */
  public getLogsByType(type: ErrorLog['type']): ErrorLog[] {
    return this.logs.filter(log => log.type === type);
  }

  /**
   * Get logs by severity
   */
  public getLogsBySeverity(severity: ErrorLog['severity']): ErrorLog[] {
    return this.logs.filter(log => log.severity === severity);
  }

  /**
   * Clear all logs
   */
  public clearLogs(): void {
    this.logs = [];
    if (this.config.enableLocalStorage) {
      localStorage.removeItem('error_tracking_logs');
    }
  }

  /**
   * Add error listener
   */
  public addListener(listener: (error: ErrorLog) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Remove error listener
   */
  public removeListener(listener: (error: ErrorLog) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Set user context
   */
  public setUser(userId: string, context?: Record<string, any>): void {
    this.config.userId = userId;
    this.logInfo('User context set', { userId, ...context });
  }

  /**
   * Set tags for all future logs
   */
  public setTags(tags: string[]): void {
    this.config = { ...this.config, tags };
  }

  /**
   * Export logs for analysis
   */
  public exportLogs(): string {
    return JSON.stringify({
      sessionId: this.sessionId,
      timestamp: Date.now(),
      config: this.config,
      logs: this.logs,
      metrics: this.getMetrics(),
    }, null, 2);
  }

  /**
   * Create error log entry
   */
  private createErrorLog(
    type: ErrorLog['type'],
    message: string,
    stack?: string,
    severity: ErrorLog['severity'] = 'medium',
    context?: Record<string, any>,
    tags?: string[]
  ): ErrorLog {
    return {
      id: this.generateId(),
      timestamp: Date.now(),
      type,
      message,
      stack,
      url: window.location.href,
      userAgent: navigator.userAgent,
      userId: this.config.userId,
      sessionId: this.sessionId,
      context,
      severity,
      tags: [...(tags || []), ...(this.config.tags || [])],
      fingerprint: this.generateFingerprint(message, stack),
    };
  }

  /**
   * Add log entry
   */
  private addLog(errorLog: ErrorLog): void {
    // Apply sampling
    if (Math.random() > this.config.samplingRate) {
      return;
    }

    this.logs.push(errorLog);

    // Maintain max logs limit
    if (this.logs.length > this.config.maxLogs) {
      this.logs = this.logs.slice(-this.config.maxLogs);
    }

    // Store in localStorage
    if (this.config.enableLocalStorage) {
      this.storeLogs();
    }

    // Send to remote endpoint
    if (this.config.enableRemoteLogging && this.config.apiEndpoint) {
      this.sendToRemote(errorLog);
    }

    // Notify listeners
    this.listeners.forEach(listener => {
      try {
        listener(errorLog);
      } catch (error) {
        console.error('Error in error tracking listener:', error);
      }
    });
  }

  /**
   * Setup global error handlers
   */
  private setupGlobalErrorHandlers(): void {
    window.addEventListener('error', (event) => {
      const errorLog = this.createErrorLog(
        'error',
        event.message,
        event.error?.stack,
        'high',
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
        ['global', 'javascript']
      );
      this.addLog(errorLog);
    });
  }

  /**
   * Setup console capture
   */
  private setupConsoleCapture(): void {
    if (!this.config.enableConsoleCapture) return;

    console.error = (...args) => {
      this.originalConsoleError.apply(console, args);
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      
      const errorLog = this.createErrorLog(
        'error',
        message,
        undefined,
        'medium',
        { consoleArgs: args },
        ['console']
      );
      this.addLog(errorLog);
    };

    console.warn = (...args) => {
      this.originalConsoleWarn.apply(console, args);
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      
      const errorLog = this.createErrorLog(
        'warning',
        message,
        undefined,
        'low',
        { consoleArgs: args },
        ['console']
      );
      this.addLog(errorLog);
    };
  }

  /**
   * Setup unhandled rejection handler
   */
  private setupUnhandledRejectionHandler(): void {
    if (!this.config.enableUnhandledRejection) return;

    window.addEventListener('unhandledrejection', (event) => {
      const errorLog = this.createErrorLog(
        'error',
        `Unhandled Promise Rejection: ${event.reason}`,
        event.reason?.stack,
        'critical',
        { reason: event.reason },
        ['promise', 'unhandled']
      );
      this.addLog(errorLog);
    });
  }

  /**
   * Setup resource error handler
   */
  private setupResourceErrorHandler(): void {
    if (!this.config.enableResourceErrors) return;

    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        const target = event.target as HTMLElement;
        const errorLog = this.createErrorLog(
          'error',
          `Resource Load Error: ${target.tagName}`,
          undefined,
          'medium',
          {
            tagName: target.tagName,
            src: (target as any).src || (target as any).href,
            outerHTML: target.outerHTML,
          },
          ['resource', 'network']
        );
        this.addLog(errorLog);
      }
    }, true);
  }

  /**
   * Store logs in localStorage
   */
  private storeLogs(): void {
    try {
      const logsToStore = this.logs.slice(-100); // Store only last 100 logs
      localStorage.setItem('error_tracking_logs', JSON.stringify(logsToStore));
    } catch (error) {
      console.warn('Failed to store error logs:', error);
    }
  }

  /**
   * Load stored logs from localStorage
   */
  private loadStoredLogs(): void {
    if (!this.config.enableLocalStorage) return;

    try {
      const stored = localStorage.getItem('error_tracking_logs');
      if (stored) {
        const logs = JSON.parse(stored);
        if (Array.isArray(logs)) {
          this.logs = logs;
        }
      }
    } catch (error) {
      console.warn('Failed to load stored error logs:', error);
    }
  }

  /**
   * Send error to remote endpoint
   */
  private async sendToRemote(errorLog: ErrorLog): Promise<void> {
    if (!this.config.apiEndpoint) return;

    try {
      await fetch(this.config.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.apiKey && { 'Authorization': `Bearer ${this.config.apiKey}` }),
        },
        body: JSON.stringify({
          ...errorLog,
          environment: this.config.environment,
          release: this.config.release,
        }),
      });
    } catch (error) {
      console.warn('Failed to send error to remote endpoint:', error);
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate error fingerprint for deduplication
   */
  private generateFingerprint(message: string, stack?: string): string {
    const content = stack || message;
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }
}

// Create singleton instance
export const errorTracker = new ErrorTrackingService({
  apiEndpoint: '/api/errors',
  environment: process.env.NODE_ENV || 'development',
  enableRemoteLogging: process.env.NODE_ENV === 'production',
});

// Auto-initialize in browser environment
if (typeof window !== 'undefined') {
  errorTracker.init();
}

export default errorTracker;