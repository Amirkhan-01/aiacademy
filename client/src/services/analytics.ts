// Analytics and Performance Monitoring Service

// Type declarations for global objects
declare global {
  interface Window {
    dataLayer: any[];
  }
}

interface AnalyticsEvent {
  action: string;
  category: string;
  label?: string;
  value?: number;
}

interface PerformanceMetrics {
  pageLoadTime: number;
  firstContentfulPaint: number;
  largestContentfulPaint: number;
  cumulativeLayoutShift: number;
  firstInputDelay: number;
}

class AnalyticsService {
  private isInitialized = false;
  private userId: string | null = null;

  // Initialize analytics
  init(trackingId?: string) {
    if (this.isInitialized) return;

    // Google Analytics 4
    if (trackingId && typeof window !== 'undefined') {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${trackingId}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      function gtag(...args: any[]) {
        window.dataLayer.push(args);
      }
      
      gtag('js', new Date());
      gtag('config', trackingId, {
        page_title: document.title,
        page_location: window.location.href,
      });

      // Store gtag globally
      (window as any).gtag = gtag;
    }

    // Initialize performance monitoring
    this.initPerformanceMonitoring();
    
    this.isInitialized = true;
  }

  // Set user ID for tracking
  setUserId(userId: string) {
    this.userId = userId;
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('config', 'GA_MEASUREMENT_ID', {
        user_id: userId,
      });
    }
  }

  // Track page views
  trackPageView(path: string, title?: string) {
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('config', 'GA_MEASUREMENT_ID', {
        page_path: path,
        page_title: title || document.title,
      });
    }

    // Custom page view tracking
    this.trackEvent({
      action: 'page_view',
      category: 'navigation',
      label: path,
    });
  }

  // Track custom events
  trackEvent({ action, category, label, value }: AnalyticsEvent) {
    // Google Analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', action, {
        event_category: category,
        event_label: label,
        value: value,
        user_id: this.userId,
      });
    }

    // Console logging for development
    if (import.meta.env.DEV) {
      console.log('Analytics Event:', { action, category, label, value });
    }

    // Send to custom analytics endpoint
    this.sendCustomEvent({ action, category, label, value });
  }

  // Track course interactions
  trackCourseEvent(action: string, courseId: string, courseName?: string) {
    this.trackEvent({
      action,
      category: 'course',
      label: `${courseId}${courseName ? ` - ${courseName}` : ''}`,
    });
  }

  // Track playground usage
  trackPlaygroundEvent(action: string, language?: string) {
    this.trackEvent({
      action,
      category: 'playground',
      label: language,
    });
  }

  // Track user authentication
  trackAuthEvent(action: 'login' | 'register' | 'logout', method?: string) {
    this.trackEvent({
      action,
      category: 'authentication',
      label: method,
    });
  }

  // Track errors
  trackError(error: Error, context?: string) {
    this.trackEvent({
      action: 'error',
      category: 'javascript',
      label: `${context ? context + ': ' : ''}${error.message}`,
    });

    // Send error to monitoring service
    if (import.meta.env.PROD) {
      this.sendErrorReport(error, context);
    }
  }

  // Performance monitoring
  private initPerformanceMonitoring() {
    if (typeof window === 'undefined') return;

    // Web Vitals
    this.measureWebVitals();

    // Custom performance metrics
    window.addEventListener('load', () => {
      setTimeout(() => {
        this.measurePerformanceMetrics();
      }, 0);
    });
  }

  private measureWebVitals() {
    // Largest Contentful Paint
    new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.trackEvent({
        action: 'web_vital',
        category: 'performance',
        label: 'LCP',
        value: Math.round(lastEntry.startTime),
      });
    }).observe({ entryTypes: ['largest-contentful-paint'] });

    // First Input Delay
    new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      entries.forEach((entry: any) => {
        this.trackEvent({
          action: 'web_vital',
          category: 'performance',
          label: 'FID',
          value: Math.round(entry.processingStart - entry.startTime),
        });
      });
    }).observe({ entryTypes: ['first-input'] });

    // Cumulative Layout Shift
    let clsValue = 0;
    new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      entries.forEach((entry: any) => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      });
      
      this.trackEvent({
        action: 'web_vital',
        category: 'performance',
        label: 'CLS',
        value: Math.round(clsValue * 1000),
      });
    }).observe({ entryTypes: ['layout-shift'] });
  }

  private measurePerformanceMetrics() {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    
    if (navigation) {
      const metrics: PerformanceMetrics = {
        pageLoadTime: Math.round(navigation.loadEventEnd - navigation.fetchStart),
        firstContentfulPaint: 0,
        largestContentfulPaint: 0,
        cumulativeLayoutShift: 0,
        firstInputDelay: 0,
      };

      // Get paint metrics
      const paintEntries = performance.getEntriesByType('paint');
      paintEntries.forEach((entry) => {
        if (entry.name === 'first-contentful-paint') {
          metrics.firstContentfulPaint = Math.round(entry.startTime);
        }
      });

      // Send performance data
      this.trackEvent({
        action: 'performance_metrics',
        category: 'performance',
        label: 'page_load',
        value: metrics.pageLoadTime,
      });
    }
  }

  // Send custom events to backend
  private async sendCustomEvent(event: AnalyticsEvent) {
    try {
      if (import.meta.env.PROD) {
        await fetch('/api/analytics/events', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...event,
            userId: this.userId,
            timestamp: new Date().toISOString(),
            url: window.location.href,
            userAgent: navigator.userAgent,
          }),
        });
      }
    } catch (error) {
      console.error('Failed to send analytics event:', error);
    }
  }

  // Send error reports
  private async sendErrorReport(error: Error, context?: string) {
    try {
      await fetch('/api/analytics/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: error.message,
          stack: error.stack,
          context,
          userId: this.userId,
          timestamp: new Date().toISOString(),
          url: window.location.href,
          userAgent: navigator.userAgent,
        }),
      });
    } catch (reportError) {
      console.error('Failed to send error report:', reportError);
    }
  }
}

// Create singleton instance
export const analytics = new AnalyticsService();

// React hook for analytics
export const useAnalytics = () => {
  return {
    trackEvent: analytics.trackEvent.bind(analytics),
    trackPageView: analytics.trackPageView.bind(analytics),
    trackCourseEvent: analytics.trackCourseEvent.bind(analytics),
    trackPlaygroundEvent: analytics.trackPlaygroundEvent.bind(analytics),
    trackAuthEvent: analytics.trackAuthEvent.bind(analytics),
    trackError: analytics.trackError.bind(analytics),
    setUserId: analytics.setUserId.bind(analytics),
  };
};

// Initialize analytics
if (typeof window !== 'undefined') {
  const trackingId = import.meta.env.VITE_GA_TRACKING_ID;
  analytics.init(trackingId);
}

export default analytics;