/**
 * Health Dashboard Component Tests
 * Comprehensive test suite for the health monitoring dashboard
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HealthDashboard from './HealthDashboard';
import { healthCheckService } from '../services/healthCheck';

// Mock the health check service
vi.mock('../services/healthCheck', () => ({
  healthCheckService: {
    runHealthCheck: vi.fn(),
    startMonitoring: vi.fn(),
    stopMonitoring: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    getLastResult: vi.fn(),
  },
}));

const mockHealthCheckService = healthCheckService as any;

describe('HealthDashboard', () => {
  const mockHealthyResult = {
    status: 'healthy' as const,
    timestamp: Date.now(),
    checks: {
      api: { status: 'pass' as const, message: 'API is healthy', responseTime: 150 },
      dom: { status: 'pass' as const, message: 'DOM is ready' },
      localStorage: { status: 'pass' as const, message: 'Local storage working' },
      memory: { 
        status: 'pass' as const, 
        message: 'Memory usage normal',
        details: { usagePercent: 45 }
      },
      network: { status: 'pass' as const, message: 'Network is online' },
      performance: { status: 'pass' as const, message: 'Performance is good' },
      errors: { status: 'pass' as const, message: 'No recent errors' },
      browser: { 
        status: 'pass' as const, 
        message: 'Browser fully supported',
        details: { features: ['fetch', 'localStorage', 'Worker'] }
      },
    },
    overall: {
      score: 95,
      message: 'All systems operational',
    },
  };

  const mockWarningResult = {
    ...mockHealthyResult,
    status: 'warning' as const,
    checks: {
      ...mockHealthyResult.checks,
      api: { status: 'warn' as const, message: 'API slow response', responseTime: 2500 },
      memory: { 
        status: 'warn' as const, 
        message: 'Elevated memory usage',
        details: { usagePercent: 75 }
      },
    },
    overall: {
      score: 65,
      message: 'Some issues detected',
    },
  };

  const mockCriticalResult = {
    ...mockHealthyResult,
    status: 'critical' as const,
    checks: {
      ...mockHealthyResult.checks,
      api: { status: 'fail' as const, message: 'API unreachable', responseTime: 0 },
      network: { status: 'fail' as const, message: 'Network offline' },
      memory: { 
        status: 'fail' as const, 
        message: 'High memory usage',
        details: { usagePercent: 90 }
      },
    },
    overall: {
      score: 25,
      message: 'Critical issues detected',
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockHealthCheckService.runHealthCheck.mockResolvedValue(mockHealthyResult);
    mockHealthCheckService.getLastResult.mockReturnValue(null);
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('Rendering', () => {
    it('should render the dashboard with initial loading state', () => {
      render(<HealthDashboard />);
      
      expect(screen.getByText('System Health Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('should render healthy status correctly', async () => {
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Healthy')).toBeInTheDocument();
        expect(screen.getByText('All systems operational')).toBeInTheDocument();
        expect(screen.getByText('95%')).toBeInTheDocument();
      });
    });

    it('should render warning status correctly', async () => {
      mockHealthCheckService.runHealthCheck.mockResolvedValue(mockWarningResult);
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Warning')).toBeInTheDocument();
        expect(screen.getByText('Some issues detected')).toBeInTheDocument();
        expect(screen.getByText('65%')).toBeInTheDocument();
      });
    });

    it('should render critical status correctly', async () => {
      mockHealthCheckService.runHealthCheck.mockResolvedValue(mockCriticalResult);
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Critical')).toBeInTheDocument();
        expect(screen.getByText('Critical issues detected')).toBeInTheDocument();
        expect(screen.getByText('25%')).toBeInTheDocument();
      });
    });

    it('should display timestamp correctly', async () => {
      const fixedTime = new Date('2024-01-01T12:00:00Z').getTime();
      const resultWithFixedTime = { ...mockHealthyResult, timestamp: fixedTime };
      mockHealthCheckService.runHealthCheck.mockResolvedValue(resultWithFixedTime);
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText(/Last updated:/)).toBeInTheDocument();
      });
    });
  });

  describe('Health Checks Display', () => {
    it('should display all health checks', async () => {
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('API Health')).toBeInTheDocument();
        expect(screen.getByText('DOM Health')).toBeInTheDocument();
        expect(screen.getByText('Local Storage')).toBeInTheDocument();
        expect(screen.getByText('Memory Usage')).toBeInTheDocument();
        expect(screen.getByText('Network')).toBeInTheDocument();
        expect(screen.getByText('Performance')).toBeInTheDocument();
        expect(screen.getByText('Error Rate')).toBeInTheDocument();
        expect(screen.getByText('Browser Support')).toBeInTheDocument();
      });
    });

    it('should show check details when expanded', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('API Health')).toBeInTheDocument();
      });
      
      const expandButton = screen.getByText('Show Details');
      await user.click(expandButton);
      
      expect(screen.getByText('Response Time: 150ms')).toBeInTheDocument();
      expect(screen.getByText('Memory Usage: 45%')).toBeInTheDocument();
    });

    it('should hide check details when collapsed', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('API Health')).toBeInTheDocument();
      });
      
      // Expand first
      const expandButton = screen.getByText('Show Details');
      await user.click(expandButton);
      
      expect(screen.getByText('Response Time: 150ms')).toBeInTheDocument();
      
      // Then collapse
      const collapseButton = screen.getByText('Hide Details');
      await user.click(collapseButton);
      
      expect(screen.queryByText('Response Time: 150ms')).not.toBeInTheDocument();
    });

    it('should display correct status icons', async () => {
      render(<HealthDashboard />);
      
      await waitFor(() => {
        const passIcons = screen.getAllByText('✅');
        expect(passIcons).toHaveLength(8); // All checks passing
      });
    });

    it('should display warning and error icons correctly', async () => {
      mockHealthCheckService.runHealthCheck.mockResolvedValue(mockCriticalResult);
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getAllByText('❌')).toHaveLength(3); // Failed checks
        expect(screen.getAllByText('✅')).toHaveLength(5); // Passing checks
      });
    });
  });

  describe('Auto-refresh Functionality', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should enable auto-refresh when toggled', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Auto-refresh')).toBeInTheDocument();
      });
      
      const autoRefreshToggle = screen.getByRole('checkbox');
      await user.click(autoRefreshToggle);
      
      expect(autoRefreshToggle).toBeChecked();
    });

    it('should refresh automatically when enabled', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(mockHealthCheckService.runHealthCheck).toHaveBeenCalledTimes(1);
      });
      
      // Enable auto-refresh
      const autoRefreshToggle = screen.getByRole('checkbox');
      await user.click(autoRefreshToggle);
      
      // Fast-forward time
      vi.advanceTimersByTime(30000); // 30 seconds
      
      await waitFor(() => {
        expect(mockHealthCheckService.runHealthCheck).toHaveBeenCalledTimes(2);
      });
    });

    it('should stop auto-refresh when disabled', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      // Enable auto-refresh
      const autoRefreshToggle = screen.getByRole('checkbox');
      await user.click(autoRefreshToggle);
      
      // Disable auto-refresh
      await user.click(autoRefreshToggle);
      
      // Fast-forward time
      vi.advanceTimersByTime(30000);
      
      // Should not call again after disabling
      expect(mockHealthCheckService.runHealthCheck).toHaveBeenCalledTimes(1);
    });
  });

  describe('Manual Refresh', () => {
    it('should refresh when refresh button is clicked', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(mockHealthCheckService.runHealthCheck).toHaveBeenCalledTimes(1);
      });
      
      const refreshButton = screen.getByText('Refresh');
      await user.click(refreshButton);
      
      expect(mockHealthCheckService.runHealthCheck).toHaveBeenCalledTimes(2);
    });

    it('should show loading state during refresh', async () => {
      const user = userEvent.setup();
      
      // Make the health check take some time
      mockHealthCheckService.runHealthCheck.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockHealthyResult), 100))
      );
      
      render(<HealthDashboard />);
      
      const refreshButton = screen.getByText('Refresh');
      await user.click(refreshButton);
      
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('should disable refresh button during loading', async () => {
      const user = userEvent.setup();
      
      // Make the health check take some time
      mockHealthCheckService.runHealthCheck.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockHealthyResult), 100))
      );
      
      render(<HealthDashboard />);
      
      const refreshButton = screen.getByText('Refresh');
      await user.click(refreshButton);
      
      expect(refreshButton).toBeDisabled();
    });
  });

  describe('Error Handling', () => {
    it('should handle health check errors gracefully', async () => {
      mockHealthCheckService.runHealthCheck.mockRejectedValue(new Error('Health check failed'));
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Error loading health data')).toBeInTheDocument();
      });
    });

    it('should show retry option on error', async () => {
      const user = userEvent.setup();
      mockHealthCheckService.runHealthCheck.mockRejectedValue(new Error('Health check failed'));
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument();
      });
      
      // Reset mock to succeed
      mockHealthCheckService.runHealthCheck.mockResolvedValue(mockHealthyResult);
      
      const retryButton = screen.getByText('Retry');
      await user.click(retryButton);
      
      await waitFor(() => {
        expect(screen.getByText('Healthy')).toBeInTheDocument();
      });
    });

    it('should handle missing health data gracefully', async () => {
      mockHealthCheckService.runHealthCheck.mockResolvedValue(null);
      
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('No health data available')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', async () => {
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByRole('main')).toHaveAttribute('aria-label', 'System Health Dashboard');
        expect(screen.getByRole('button', { name: /refresh/i })).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: /auto-refresh/i })).toBeInTheDocument();
      });
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<HealthDashboard />);
      
      await waitFor(() => {
        expect(screen.getByText('Refresh')).toBeInTheDocument();
      });
      
      // Tab through interactive elements
      await user.tab();
      expect(screen.getByText('Refresh')).toHaveFocus();
      
      await user.tab();
      expect(screen.getByRole('checkbox')).toHaveFocus();
      
      await user.tab();
      expect(screen.getByText('Show Details')).toHaveFocus();
    });

    it('should announce status changes to screen readers', async () => {
      render(<HealthDashboard />);
      
      await waitFor(() => {
        const statusRegion = screen.getByRole('status');
        expect(statusRegion).toBeInTheDocument();
        expect(statusRegion).toHaveTextContent('Healthy');
      });
    });
  });

  describe('Performance', () => {
    it('should not cause memory leaks with listeners', () => {
      const { unmount } = render(<HealthDashboard />);
      
      expect(mockHealthCheckService.addListener).toHaveBeenCalled();
      
      unmount();
      
      expect(mockHealthCheckService.removeListener).toHaveBeenCalled();
    });

    it('should cleanup timers on unmount', () => {
      vi.useFakeTimers();
      const { unmount } = render(<HealthDashboard />);
      
      unmount();
      
      // Should not throw or cause issues
      vi.advanceTimersByTime(30000);
      
      vi.useRealTimers();
    });
  });

  describe('Responsive Design', () => {
    it('should render correctly on mobile viewports', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });
      
      render(<HealthDashboard />);
      
      expect(screen.getByText('System Health Dashboard')).toBeInTheDocument();
    });

    it('should render correctly on desktop viewports', () => {
      // Mock desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1920,
      });
      
      render(<HealthDashboard />);
      
      expect(screen.getByText('System Health Dashboard')).toBeInTheDocument();
    });
  });
});