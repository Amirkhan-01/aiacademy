import React, { useState, useEffect } from 'react';
import HealthDashboard from './HealthDashboard';
import PerformanceMonitor from './PerformanceMonitor';
import { ErrorTrackingDashboard } from './ErrorTrackingDashboard';

interface SystemStatus {
  overall: 'healthy' | 'warning' | 'critical';
  health: {
    status: 'healthy' | 'warning' | 'critical';
    score: number;
    issues: number;
  };
  performance: {
    status: 'good' | 'fair' | 'poor';
    score: number;
    alerts: number;
  };
  errors: {
    status: 'low' | 'medium' | 'high';
    count: number;
    rate: number;
  };
  uptime: number;
  lastUpdated: number;
}

const SystemDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'health' | 'performance' | 'errors'>('overview');
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    overall: 'healthy',
    health: { status: 'healthy', score: 100, issues: 0 },
    performance: { status: 'good', score: 95, alerts: 0 },
    errors: { status: 'low', count: 0, rate: 0 },
    uptime: 0,
    lastUpdated: Date.now(),
  });
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    // Initialize system monitoring
    updateSystemStatus();
    
    // Update system status every 30 seconds
    const interval = setInterval(updateSystemStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const updateSystemStatus = async () => {
    try {
      // This would integrate with your actual monitoring services
      const [healthData, performanceData, errorData] = await Promise.all([
        fetchHealthStatus(),
        fetchPerformanceStatus(),
        fetchErrorStatus(),
      ]);

      const overall = determineOverallStatus(healthData, performanceData, errorData);

      setSystemStatus({
        overall,
        health: healthData,
        performance: performanceData,
        errors: errorData,
        uptime: getUptime(),
        lastUpdated: Date.now(),
      });
    } catch (error) {
      console.error('Failed to update system status:', error);
    }
  };

  const fetchHealthStatus = async () => {
    // Mock implementation - replace with actual API calls
    return {
      status: 'healthy' as const,
      score: 98,
      issues: 0,
    };
  };

  const fetchPerformanceStatus = async () => {
    // Mock implementation - replace with actual API calls
    return {
      status: 'good' as const,
      score: 92,
      alerts: 1,
    };
  };

  const fetchErrorStatus = async () => {
    // Mock implementation - replace with actual API calls
    const errorLogs = JSON.parse(localStorage.getItem('errorLogs') || '[]');
    const recentErrors = errorLogs.filter((log: any) => 
      Date.now() - log.timestamp < 60 * 60 * 1000 // Last hour
    );

    return {
      status: (recentErrors.length > 10 ? 'high' : recentErrors.length > 5 ? 'medium' : 'low') as 'low' | 'medium' | 'high',
      count: recentErrors.length,
      rate: (recentErrors.length / 60) * 100, // Errors per minute as percentage
    };
  };

  const determineOverallStatus = (health: any, performance: any, errors: any): 'healthy' | 'warning' | 'critical' => {
    if (health.status === 'critical' || performance.status === 'poor' || errors.status === 'high') {
      return 'critical';
    }
    if (health.status === 'warning' || performance.status === 'fair' || errors.status === 'medium') {
      return 'warning';
    }
    return 'healthy';
  };

  const getUptime = (): number => {
    // Calculate uptime since page load
    const startTime = parseInt(sessionStorage.getItem('appStartTime') || Date.now().toString());
    return Date.now() - startTime;
  };

  const formatUptime = (uptime: number): string => {
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
    if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'healthy':
      case 'good':
      case 'low':
        return 'text-green-600 bg-green-100';
      case 'warning':
      case 'fair':
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'critical':
      case 'poor':
      case 'high':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string): string => {
    switch (status) {
      case 'healthy':
      case 'good':
      case 'low':
        return '✅';
      case 'warning':
      case 'fair':
      case 'medium':
        return '⚠️';
      case 'critical':
      case 'poor':
      case 'high':
        return '🚨';
      default:
        return '❓';
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'health', label: 'Health', icon: '🏥' },
    { id: 'performance', label: 'Performance', icon: '⚡' },
    { id: 'errors', label: 'Errors', icon: '🐛' },
  ] as const;

  return (
    <div className={`${isFullscreen ? 'fixed inset-0 z-50 bg-white' : 'relative'} p-6`}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">System Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Real-time monitoring and analytics for AI Academy
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <p className="text-sm text-gray-500">Last Updated</p>
            <p className="text-sm font-medium">
              {new Date(systemStatus.lastUpdated).toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 font-medium"
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
          <button
            onClick={updateSystemStatus}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* System Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {/* Overall Status */}
        <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Overall Status</h3>
              <p className={`text-lg font-bold capitalize ${getStatusColor(systemStatus.overall).split(' ')[0]}`}>
                {getStatusIcon(systemStatus.overall)} {systemStatus.overall}
              </p>
            </div>
          </div>
        </div>

        {/* Health Status */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Health</h3>
              <p className={`text-lg font-bold ${getStatusColor(systemStatus.health.status).split(' ')[0]}`}>
                {systemStatus.health.score}%
              </p>
              <p className="text-xs text-gray-500">{systemStatus.health.issues} issues</p>
            </div>
            <span className="text-2xl">{getStatusIcon(systemStatus.health.status)}</span>
          </div>
        </div>

        {/* Performance Status */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Performance</h3>
              <p className={`text-lg font-bold ${getStatusColor(systemStatus.performance.status).split(' ')[0]}`}>
                {systemStatus.performance.score}%
              </p>
              <p className="text-xs text-gray-500">{systemStatus.performance.alerts} alerts</p>
            </div>
            <span className="text-2xl">{getStatusIcon(systemStatus.performance.status)}</span>
          </div>
        </div>

        {/* Error Status */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Errors</h3>
              <p className={`text-lg font-bold ${getStatusColor(systemStatus.errors.status).split(' ')[0]}`}>
                {systemStatus.errors.count}
              </p>
              <p className="text-xs text-gray-500">{systemStatus.errors.rate.toFixed(1)}% rate</p>
            </div>
            <span className="text-2xl">{getStatusIcon(systemStatus.errors.status)}</span>
          </div>
        </div>

        {/* Uptime */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Uptime</h3>
              <p className="text-lg font-bold text-green-600">
                {formatUptime(systemStatus.uptime)}
              </p>
              <p className="text-xs text-gray-500">Session time</p>
            </div>
            <span className="text-2xl">⏱️</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white">
                <h3 className="text-lg font-semibold mb-2">System Health</h3>
                <p className="text-3xl font-bold">{systemStatus.health.score}%</p>
                <p className="text-blue-100">All systems operational</p>
              </div>
              
              <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-lg text-white">
                <h3 className="text-lg font-semibold mb-2">Performance</h3>
                <p className="text-3xl font-bold">{systemStatus.performance.score}%</p>
                <p className="text-green-100">Optimal performance</p>
              </div>
              
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-lg text-white">
                <h3 className="text-lg font-semibold mb-2">Error Rate</h3>
                <p className="text-3xl font-bold">{systemStatus.errors.rate.toFixed(1)}%</p>
                <p className="text-purple-100">Within acceptable limits</p>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-md">
                  <span className="text-green-600">✅</span>
                  <div>
                    <p className="text-sm font-medium">Health check passed</p>
                    <p className="text-xs text-gray-500">All systems operational</p>
                  </div>
                  <span className="text-xs text-gray-400 ml-auto">2 min ago</span>
                </div>
                
                <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-md">
                  <span className="text-blue-600">📊</span>
                  <div>
                    <p className="text-sm font-medium">Performance metrics updated</p>
                    <p className="text-xs text-gray-500">System performance: 92%</p>
                  </div>
                  <span className="text-xs text-gray-400 ml-auto">5 min ago</span>
                </div>
                
                <div className="flex items-center space-x-3 p-3 bg-yellow-50 rounded-md">
                  <span className="text-yellow-600">⚠️</span>
                  <div>
                    <p className="text-sm font-medium">Memory usage alert</p>
                    <p className="text-xs text-gray-500">Memory usage reached 75%</p>
                  </div>
                  <span className="text-xs text-gray-400 ml-auto">10 min ago</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'health' && <HealthDashboard />}
        {activeTab === 'performance' && <PerformanceMonitor />}
        {activeTab === 'errors' && <ErrorTrackingDashboard />}
      </div>

      {/* Footer */}
      <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm text-gray-500">
        <p>AI Academy System Dashboard - Real-time monitoring and analytics</p>
        <p>Last system restart: {new Date().toLocaleDateString()}</p>
      </div>
    </div>
  );
};

export default SystemDashboard;