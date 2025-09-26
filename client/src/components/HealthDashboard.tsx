import React, { useState, useEffect, useCallback } from 'react';

/**
 * Health Monitoring Dashboard Component
 * Real-time system health visualization and monitoring
 */
import { healthCheckService, HealthCheckResult } from '../services/healthCheck';

interface HealthDashboardProps {
  className?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

const HealthDashboard: React.FC<HealthDashboardProps> = ({
  className = '',
  autoRefresh = true,
  refreshInterval = 30000
}) => {
  const [healthData, setHealthData] = useState<HealthCheckResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  // Handle health check updates
  const handleHealthUpdate = useCallback((result: HealthCheckResult) => {
    setHealthData(result);
    setLastUpdate(new Date());
    setIsLoading(false);
  }, []);

  // Manual refresh
  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    try {
      await healthCheckService.runHealthCheck();
    } catch (error) {
      console.error('Health check failed:', error);
      setIsLoading(false);
    }
  }, []);

  // Setup health monitoring
  useEffect(() => {
    if (autoRefresh) {
      healthCheckService.addListener(handleHealthUpdate);
      healthCheckService.startMonitoring();
      
      // Get initial data
      const lastResult = healthCheckService.getLastResult();
      if (lastResult) {
        setHealthData(lastResult);
        setLastUpdate(new Date(lastResult.timestamp));
      } else {
        handleRefresh();
      }
    }

    return () => {
      if (autoRefresh) {
        healthCheckService.removeListener(handleHealthUpdate);
        healthCheckService.stopMonitoring();
      }
    };
  }, [autoRefresh, handleHealthUpdate, handleRefresh]);

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'warn':
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'fail':
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
      case 'healthy':
        return '✅';
      case 'warn':
      case 'warning':
        return '⚠️';
      case 'fail':
      case 'critical':
        return '❌';
      default:
        return '❓';
    }
  };

  // Format duration
  const formatDuration = (duration?: number) => {
    if (!duration) return 'N/A';
    return `${duration.toFixed(0)}ms`;
  };

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  if (!healthData) {
    return (
      <div className={`health-dashboard ${className}`}>
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">System Health</h3>
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? 'Loading...' : 'Check Health'}
            </button>
          </div>
          <div className="text-center py-8 text-gray-500">
            No health data available. Click "Check Health" to run diagnostics.
          </div>
        </div>
      </div>
    );
  }

  const { status, timestamp, checks, overall } = healthData;

  return (
    <div className={`health-dashboard ${className}`}>
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {/* Header */}
        <div className={`p-6 ${getStatusColor(status)}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{getStatusIcon(status)}</span>
              <div>
                <h3 className="text-lg font-semibold">System Health</h3>
                <p className="text-sm opacity-75">{overall.message}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{overall.score}%</div>
              <div className="text-xs opacity-75">
                {formatTimestamp(timestamp)}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="px-6 py-3 bg-gray-50 border-b flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-1"
            >
              <span>{isLoading ? '🔄' : '🔄'}</span>
              <span>{isLoading ? 'Checking...' : 'Refresh'}</span>
            </button>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              {isExpanded ? 'Hide Details' : 'Show Details'}
            </button>
          </div>
          {lastUpdate && (
            <div className="text-xs text-gray-500">
              Last updated: {lastUpdate.toLocaleTimeString()}
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {Object.entries(checks).map(([key, check]) => (
              <div
                key={key}
                className={`p-3 rounded-lg border ${getStatusColor(check.status)}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium uppercase tracking-wide">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <span className="text-sm">{getStatusIcon(check.status)}</span>
                </div>
                <div className="text-xs opacity-75">
                  {formatDuration(check.duration)}
                </div>
              </div>
            ))}
          </div>

          {/* Detailed View */}
          {isExpanded && (
            <div className="space-y-4">
              <h4 className="text-md font-semibold text-gray-900 border-b pb-2">
                Detailed Health Checks
              </h4>
              {Object.entries(checks).map(([key, check]) => (
                <div
                  key={key}
                  className="border rounded-lg p-4 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{getStatusIcon(check.status)}</span>
                      <h5 className="font-medium text-gray-900">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </h5>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(check.status)}`}>
                      {check.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-2">{check.message}</p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Duration: {formatDuration(check.duration)}</span>
                    {check.details && (
                      <details className="cursor-pointer">
                        <summary className="hover:text-gray-700">View Details</summary>
                        <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto max-h-32">
                          {JSON.stringify(check.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-gray-50 text-xs text-gray-500 flex items-center justify-between">
          <span>
            {Object.keys(checks).length} checks completed
          </span>
          <span>
            Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default HealthDashboard;