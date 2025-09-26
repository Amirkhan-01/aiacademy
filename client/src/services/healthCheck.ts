/**
 * Frontend Health Check Service
 * Monitors application health, performance, and connectivity
 */

// Type declarations for browser APIs
declare global {
  interface Performance {
    memory?: {
      usedJSHeapSize: number;
      totalJSHeapSize: number;
      jsHeapSizeLimit: number;
    };
  }
}

export interface HealthCheckResult {
  status: 'healthy' | 'warning' | 'critical';
  timestamp: number;
  checks: {
    [key: string]: {
      status: 'pass' | 'fail' | 'warn';
      message: string;
      duration?: number;
      details?: any;
    };
  };
  overall: {
    score: number;
    message: string;
  };
}

export interface PerformanceMetrics {
  loadTime: number;
  renderTime: number;
  memoryUsage: number;
  networkLatency: number;
  errorRate: number;
}

class HealthCheckService {
  private checkInterval: number = 30000; // 30 seconds
  private intervalId: NodeJS.Timeout | null = null;
  private listeners: ((result: HealthCheckResult) => void)[] = [];
  private lastResult: HealthCheckResult | null = null;

  /**
   * Start continuous health monitoring
   */
  startMonitoring(): void {
    this.stopMonitoring();
    this.runHealthCheck(); // Initial check
    this.intervalId = setInterval(() => {
      this.runHealthCheck();
    }, this.checkInterval);
  }

  /**
   * Stop health monitoring
   */
  stopMonitoring(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Add listener for health check results
   */
  addListener(callback: (result: HealthCheckResult) => void): void {
    this.listeners.push(callback);
  }

  /**
   * Remove listener
   */
  removeListener(callback: (result: HealthCheckResult) => void): void {
    this.listeners = this.listeners.filter(listener => listener !== callback);
  }

  /**
   * Get last health check result
   */
  getLastResult(): HealthCheckResult | null {
    return this.lastResult;
  }

  /**
   * Run comprehensive health check
   */
  async runHealthCheck(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    const checks: HealthCheckResult['checks'] = {};

    try {
      // Check DOM readiness
      checks.dom = await this.checkDOMHealth();
      
      // Check API connectivity
      checks.api = await this.checkAPIHealth();
      
      // Check local storage
      checks.localStorage = this.checkLocalStorage();
      
      // Check memory usage
      checks.memory = this.checkMemoryUsage();
      
      // Check network connectivity
      checks.network = await this.checkNetworkHealth();
      
      // Check performance metrics
      checks.performance = await this.checkPerformanceMetrics();
      
      // Check error rates
      checks.errors = this.checkErrorRates();
      
      // Check browser compatibility
      checks.browser = this.checkBrowserCompatibility();

    } catch (error) {
      checks.system = {
        status: 'fail',
        message: `Health check system error: ${error}`,
        details: { error }
      };
    }

    const result = this.calculateOverallHealth(checks, Date.now() - startTime);
    this.lastResult = result;
    
    // Notify listeners
    this.listeners.forEach(listener => listener(result));
    
    return result;
  }

  /**
   * Check DOM health and readiness
   */
  private async checkDOMHealth(): Promise<HealthCheckResult['checks'][string]> {
    const startTime = performance.now();
    
    try {
      // Check if DOM is ready
      if (document.readyState !== 'complete') {
        return {
          status: 'warn',
          message: 'DOM not fully loaded',
          duration: performance.now() - startTime
        };
      }

      // Check for critical elements
      const criticalElements = [
        'nav', 'main', '#root', '[data-testid="app"]'
      ];
      
      const missingElements = criticalElements.filter(selector => 
        !document.querySelector(selector)
      );

      if (missingElements.length > 0) {
        return {
          status: 'warn',
          message: `Missing critical elements: ${missingElements.join(', ')}`,
          duration: performance.now() - startTime,
          details: { missingElements }
        };
      }

      return {
        status: 'pass',
        message: 'DOM is healthy',
        duration: performance.now() - startTime
      };
    } catch (error) {
      return {
        status: 'fail',
        message: `DOM check failed: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Check API connectivity and response times
   */
  private async checkAPIHealth(): Promise<HealthCheckResult['checks'][string]> {
    const startTime = performance.now();
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
    
    try {
      const response = await fetch(`${apiUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      const duration = performance.now() - startTime;

      if (!response.ok) {
        return {
          status: 'fail',
          message: `API health check failed: ${response.status}`,
          duration,
          details: { status: response.status, statusText: response.statusText }
        };
      }

      const data = await response.json();
      
      if (duration > 2000) {
        return {
          status: 'warn',
          message: `API response slow: ${duration.toFixed(0)}ms`,
          duration,
          details: data
        };
      }

      return {
        status: 'pass',
        message: `API healthy: ${duration.toFixed(0)}ms`,
        duration,
        details: data
      };
    } catch (error) {
      return {
        status: 'fail',
        message: `API unreachable: ${error}`,
        duration: performance.now() - startTime,
        details: { error: error instanceof Error ? error.message : error }
      };
    }
  }

  /**
   * Check local storage functionality
   */
  private checkLocalStorage(): HealthCheckResult['checks'][string] {
    const startTime = performance.now();
    
    try {
      const testKey = '__health_check_test__';
      const testValue = Date.now().toString();
      
      localStorage.setItem(testKey, testValue);
      const retrieved = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      
      if (retrieved !== testValue) {
        return {
          status: 'fail',
          message: 'Local storage read/write failed',
          duration: performance.now() - startTime
        };
      }

      return {
        status: 'pass',
        message: 'Local storage functional',
        duration: performance.now() - startTime
      };
    } catch (error) {
      return {
        status: 'fail',
        message: `Local storage error: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Check memory usage
   */
  private checkMemoryUsage(): HealthCheckResult['checks'][string] {
    const startTime = performance.now();
    
    try {
      const memory = performance.memory;
      
      if (!memory) {
        return {
          status: 'warn',
          message: 'Memory metrics not available',
          duration: performance.now() - startTime
        };
      }

      const usedMB = memory.usedJSHeapSize / 1024 / 1024;
      const totalMB = memory.totalJSHeapSize / 1024 / 1024;
      const limitMB = memory.jsHeapSizeLimit / 1024 / 1024;
      
      const usagePercent = (usedMB / limitMB) * 100;

      if (usagePercent > 80) {
        return {
          status: 'fail',
          message: `High memory usage: ${usagePercent.toFixed(1)}%`,
          duration: performance.now() - startTime,
          details: { usedMB, totalMB, limitMB, usagePercent }
        };
      }

      if (usagePercent > 60) {
        return {
          status: 'warn',
          message: `Elevated memory usage: ${usagePercent.toFixed(1)}%`,
          duration: performance.now() - startTime,
          details: { usedMB, totalMB, limitMB, usagePercent }
        };
      }

      return {
        status: 'pass',
        message: `Memory usage normal: ${usagePercent.toFixed(1)}%`,
        duration: performance.now() - startTime,
        details: { usedMB, totalMB, limitMB, usagePercent }
      };
    } catch (error) {
      return {
        status: 'warn',
        message: `Memory check failed: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Check network connectivity
   */
  private async checkNetworkHealth(): Promise<HealthCheckResult['checks'][string]> {
    const startTime = performance.now();
    
    try {
      // Check online status
      if (!navigator.onLine) {
        return {
          status: 'fail',
          message: 'Network offline',
          duration: performance.now() - startTime
        };
      }

      // Test network speed with a small request
      const testStart = performance.now();
      await fetch('data:text/plain;base64,SGVsbG8gV29ybGQ=');
      const networkLatency = performance.now() - testStart;

      if (networkLatency > 1000) {
        return {
          status: 'warn',
          message: `High network latency: ${networkLatency.toFixed(0)}ms`,
          duration: performance.now() - startTime,
          details: { latency: networkLatency }
        };
      }

      return {
        status: 'pass',
        message: `Network healthy: ${networkLatency.toFixed(0)}ms`,
        duration: performance.now() - startTime,
        details: { latency: networkLatency }
      };
    } catch (error) {
      return {
        status: 'fail',
        message: `Network check failed: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Check performance metrics
   */
  private async checkPerformanceMetrics(): Promise<HealthCheckResult['checks'][string]> {
    const startTime = performance.now();
    
    try {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (!navigation) {
        return {
          status: 'warn',
          message: 'Performance metrics not available',
          duration: performance.now() - startTime
        };
      }

      const loadTime = navigation.loadEventEnd - navigation.fetchStart;
      const domContentLoaded = navigation.domContentLoadedEventEnd - navigation.fetchStart;
      const firstPaint = performance.getEntriesByName('first-paint')[0]?.startTime || 0;

      const metrics = {
        loadTime,
        domContentLoaded,
        firstPaint,
        ttfb: navigation.responseStart - navigation.fetchStart
      };

      if (loadTime > 5000) {
        return {
          status: 'fail',
          message: `Slow page load: ${loadTime.toFixed(0)}ms`,
          duration: performance.now() - startTime,
          details: metrics
        };
      }

      if (loadTime > 3000) {
        return {
          status: 'warn',
          message: `Moderate page load: ${loadTime.toFixed(0)}ms`,
          duration: performance.now() - startTime,
          details: metrics
        };
      }

      return {
        status: 'pass',
        message: `Performance good: ${loadTime.toFixed(0)}ms`,
        duration: performance.now() - startTime,
        details: metrics
      };
    } catch (error) {
      return {
        status: 'warn',
        message: `Performance check failed: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Check error rates from stored logs
   */
  private checkErrorRates(): HealthCheckResult['checks'][string] {
    const startTime = performance.now();
    
    try {
      const errorLogs = JSON.parse(localStorage.getItem('app_error_logs') || '[]');
      const recentErrors = errorLogs.filter((log: any) => 
        Date.now() - log.timestamp < 300000 // Last 5 minutes
      );

      if (recentErrors.length > 10) {
        return {
          status: 'fail',
          message: `High error rate: ${recentErrors.length} errors in 5 minutes`,
          duration: performance.now() - startTime,
          details: { recentErrors: recentErrors.length, totalErrors: errorLogs.length }
        };
      }

      if (recentErrors.length > 3) {
        return {
          status: 'warn',
          message: `Elevated error rate: ${recentErrors.length} errors in 5 minutes`,
          duration: performance.now() - startTime,
          details: { recentErrors: recentErrors.length, totalErrors: errorLogs.length }
        };
      }

      return {
        status: 'pass',
        message: `Error rate normal: ${recentErrors.length} errors in 5 minutes`,
        duration: performance.now() - startTime,
        details: { recentErrors: recentErrors.length, totalErrors: errorLogs.length }
      };
    } catch (error) {
      return {
        status: 'warn',
        message: `Error rate check failed: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Check browser compatibility
   */
  private checkBrowserCompatibility(): HealthCheckResult['checks'][string] {
    const startTime = performance.now();
    
    try {
      const features = {
        fetch: typeof fetch !== 'undefined',
        localStorage: typeof localStorage !== 'undefined',
        sessionStorage: typeof sessionStorage !== 'undefined',
        webWorkers: typeof Worker !== 'undefined',
        serviceWorkers: 'serviceWorker' in navigator,
        webGL: !!document.createElement('canvas').getContext('webgl'),
        es6: typeof Symbol !== 'undefined'
      };

      const unsupportedFeatures = Object.entries(features)
        .filter(([, supported]) => !supported)
        .map(([feature]) => feature);

      if (unsupportedFeatures.length > 2) {
        return {
          status: 'fail',
          message: `Browser compatibility issues: ${unsupportedFeatures.join(', ')}`,
          duration: performance.now() - startTime,
          details: { features, unsupportedFeatures }
        };
      }

      if (unsupportedFeatures.length > 0) {
        return {
          status: 'warn',
          message: `Some features unsupported: ${unsupportedFeatures.join(', ')}`,
          duration: performance.now() - startTime,
          details: { features, unsupportedFeatures }
        };
      }

      return {
        status: 'pass',
        message: 'Browser fully compatible',
        duration: performance.now() - startTime,
        details: { features }
      };
    } catch (error) {
      return {
        status: 'fail',
        message: `Browser compatibility check failed: ${error}`,
        duration: performance.now() - startTime,
        details: { error }
      };
    }
  }

  /**
   * Calculate overall health score
   */
  private calculateOverallHealth(
    checks: HealthCheckResult['checks'], 
    totalDuration: number
  ): HealthCheckResult {
    const checkResults = Object.values(checks);
    const passCount = checkResults.filter(check => check.status === 'pass').length;
    const warnCount = checkResults.filter(check => check.status === 'warn').length;
    const failCount = checkResults.filter(check => check.status === 'fail').length;
    
    const totalChecks = checkResults.length;
    const score = ((passCount * 100) + (warnCount * 50)) / totalChecks;
    
    let status: 'healthy' | 'warning' | 'critical';
    let message: string;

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
        message: `${message} (${totalDuration.toFixed(0)}ms)`
      }
    };
  }
}

// Export singleton instance
export const healthCheckService = new HealthCheckService();

// Auto-start monitoring in production
if (import.meta.env.PROD) {
  healthCheckService.startMonitoring();
}