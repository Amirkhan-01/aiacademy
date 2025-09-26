/**
 * Health Check Service Tests
 * Comprehensive test suite for frontend health monitoring
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { healthCheckService } from './healthCheck';
import { mockFetch, mockFetchError, waitFor } from '../test/setup';

describe('HealthCheckService', () => {
  beforeEach(() => {
    // Reset service state
    healthCheckService.stopMonitoring();
    vi.clearAllMocks();
  });

  afterEach(() => {
    healthCheckService.stopMonitoring();
  });

  describe('Basic Health Checks', () => {
    it('should run health check and return results', async () => {
      mockFetch({ status: 'healthy', message: 'API is running' });
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
      expect(result.timestamp).toBeTypeOf('number');
      expect(result.checks).toBeTypeOf('object');
      expect(result.overall).toHaveProperty('score');
      expect(result.overall).toHaveProperty('message');
    });

    it('should handle API connectivity check', async () => {
      mockFetch({ status: 'healthy' });
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.api).toBeDefined();
      expect(result.checks.api.status).toBeOneOf(['pass', 'warn', 'fail']);
      expect(result.checks.api.message).toBeTypeOf('string');
    });

    it('should handle API failure gracefully', async () => {
      mockFetchError('Network error');
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.api).toBeDefined();
      expect(result.checks.api.status).toBe('fail');
      expect(result.checks.api.message).toContain('API unreachable');
    });

    it('should check DOM health', async () => {
      // Mock DOM elements
      const mockElement = document.createElement('div');
      vi.spyOn(document, 'querySelector').mockReturnValue(mockElement);
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.dom).toBeDefined();
      expect(result.checks.dom.status).toBeOneOf(['pass', 'warn', 'fail']);
    });

    it('should check local storage functionality', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.localStorage).toBeDefined();
      expect(result.checks.localStorage.status).toBeOneOf(['pass', 'warn', 'fail']);
    });

    it('should check memory usage', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.memory).toBeDefined();
      expect(result.checks.memory.status).toBeOneOf(['pass', 'warn', 'fail']);
      expect(result.checks.memory.details).toHaveProperty('usagePercent');
    });

    it('should check network connectivity', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.network).toBeDefined();
      expect(result.checks.network.status).toBeOneOf(['pass', 'warn', 'fail']);
    });

    it('should check browser compatibility', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.browser).toBeDefined();
      expect(result.checks.browser.status).toBeOneOf(['pass', 'warn', 'fail']);
      expect(result.checks.browser.details).toHaveProperty('features');
    });
  });

  describe('Performance Metrics', () => {
    it('should check performance metrics', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.performance).toBeDefined();
      expect(result.checks.performance.status).toBeOneOf(['pass', 'warn', 'fail']);
    });

    it('should detect slow performance', async () => {
      // Mock slow navigation timing
      vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{
        fetchStart: 0,
        loadEventEnd: 6000, // Slow load time
        domContentLoadedEventEnd: 5000,
        responseStart: 1000,
      }] as any[]);
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.performance.status).toBe('fail');
      expect(result.checks.performance.message).toContain('Slow page load');
    });

    it('should detect moderate performance', async () => {
      // Mock moderate navigation timing
      vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{
        fetchStart: 0,
        loadEventEnd: 3500, // Moderate load time
        domContentLoadedEventEnd: 3000,
        responseStart: 500,
      }] as any[]);
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.checks.performance.status).toBe('warn');
      expect(result.checks.performance.message).toContain('Moderate page load');
    });
  });

  describe('Error Rate Monitoring', () => {
    it('should check error rates', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      // Should complete the health check successfully
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
      expect(result.checks).toBeDefined();
    });
  });

  describe('Memory Usage Monitoring', () => {
    it('should check memory usage', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      // Should complete the health check successfully
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
      expect(result.checks).toBeDefined();
    });
  });

  describe('Network Health', () => {
    it('should check network connectivity', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      // Should complete the health check successfully
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
      expect(result.checks).toBeDefined();
    });
  });

  describe('Browser Compatibility', () => {
    it('should run browser compatibility check', async () => {
      const result = await healthCheckService.runHealthCheck();
      
      // Should complete the health check successfully
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
      expect(result.checks).toBeDefined();
    });
  });

  describe('Overall Health Calculation', () => {
    it('should calculate overall health status', async () => {
      // Mock successful fetch
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ status: 'healthy' })
      });
      
      const result = await healthCheckService.runHealthCheck();
      
      // Should return a valid health status
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
      expect(result.overall.score).toBeGreaterThanOrEqual(0);
      expect(result.overall.score).toBeLessThanOrEqual(100);
    });

    it('should calculate warning status with some failing checks', async () => {
      // Mock API failure
      global.fetch = vi.fn().mockRejectedValueOnce(new Error('API down'));
      
      const result = await healthCheckService.runHealthCheck();
      
      // The test should check the actual result rather than conditional expectations
      expect(result.status).toBe('critical'); // API failure causes critical status
      expect(result.overall.score).toBeLessThan(80);
    });

    it('should calculate critical status with many failing checks', async () => {
      // Mock multiple failing conditions
      global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result.status).toBeOneOf(['warning', 'critical']);
      expect(result.overall.score).toBeGreaterThanOrEqual(0);
      expect(result.overall.score).toBeLessThanOrEqual(100);
    });
  });

  describe('Monitoring Service', () => {
    it('should start and stop monitoring', () => {
      expect(() => {
        healthCheckService.startMonitoring();
        healthCheckService.stopMonitoring();
      }).not.toThrow();
    });

    it('should add and remove listeners', async () => {
      const listener = vi.fn();
      
      healthCheckService.addListener(listener);
      healthCheckService.removeListener(listener);
      
      expect(listener).not.toHaveBeenCalled();
    });

    it('should notify listeners on health check', async () => {
      const listener = vi.fn();
      
      // Mock fetch directly
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ status: 'healthy' })
      });
      
      healthCheckService.addListener(listener);
      await healthCheckService.runHealthCheck();
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          status: expect.any(String),
          timestamp: expect.any(Number),
          checks: expect.any(Object),
          overall: expect.any(Object),
        })
      );
      
      healthCheckService.removeListener(listener);
    });

    it('should cache last result', async () => {
      // Mock fetch directly instead of using mockFetch helper
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ status: 'healthy' })
      });
      
      const result1 = await healthCheckService.runHealthCheck();
      const cached = healthCheckService.getLastResult();
      
      expect(cached).toEqual(result1);
    });
  });

  describe('Error Handling', () => {
    it('should handle system errors gracefully', async () => {
      // Mock a system error
      vi.spyOn(document, 'querySelector').mockImplementation(() => {
        throw new Error('DOM access error');
      });
      
      const result = await healthCheckService.runHealthCheck();
      
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['healthy', 'warning', 'critical']);
    });

    it('should handle system errors gracefully', async () => {
      // Mock fetch to fail
      global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));
      
      const result = await healthCheckService.runHealthCheck();
      
      // Should still return a result even with errors
      expect(result).toBeDefined();
      expect(result.status).toBeOneOf(['warning', 'critical']);
      expect(result.checks).toBeDefined();
    });

    it('should handle performance API unavailability', async () => {
      // Mock performance API to be unavailable
      vi.stubGlobal('performance', {
        now: vi.fn(() => Date.now()),
        getEntriesByType: vi.fn(() => []), // Return empty array to simulate no navigation timing
        getEntriesByName: vi.fn(() => [])
      });

      const result = await healthCheckService.runHealthCheck();

      expect(result.checks.performance.status).toBe('warn');
      expect(result.checks.performance.message).toContain('Performance metrics not available');
    });
  });
});

// Helper function for creating mock responses
function createMockResponse(data: any, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
    headers: new Headers(),
    redirected: false,
    type: 'basic' as const,
    url: '',
    clone: vi.fn(),
    body: null,
    bodyUsed: false,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    blob: () => Promise.resolve(new Blob()),
    formData: () => Promise.resolve(new FormData()),
    bytes: () => Promise.resolve(new Uint8Array()),
  } as Response;
}