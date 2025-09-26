import React, { useState, useEffect, useRef } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface PerformanceMetrics {
  timestamp: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  cpu: {
    usage: number;
    cores: number;
  };
  network: {
    latency: number;
    throughput: number;
    errors: number;
  };
  vitals: {
    lcp: number;
    fid: number;
    cls: number;
    fcp: number;
    ttfb: number;
  };
  resources: {
    scripts: number;
    stylesheets: number;
    images: number;
    fonts: number;
    total: number;
  };
  errors: {
    count: number;
    rate: number;
  };
}

interface PerformanceAlert {
  id: string;
  type: 'warning' | 'error' | 'critical';
  metric: string;
  value: number;
  threshold: number;
  message: string;
  timestamp: number;
}

const PerformanceMonitor: React.FC = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics[]>([]);
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics | null>(null);
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('1h');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const metricsRef = useRef<PerformanceMetrics[]>([]);

  // Performance thresholds
  const thresholds = {
    memory: 80, // 80% memory usage
    cpu: 70, // 70% CPU usage
    latency: 1000, // 1 second
    lcp: 2500, // 2.5 seconds
    fid: 100, // 100ms
    cls: 0.1, // 0.1 CLS score
    errorRate: 5, // 5% error rate
  };

  useEffect(() => {
    if (autoRefresh) {
      startMonitoring();
    } else {
      stopMonitoring();
    }

    return () => stopMonitoring();
  }, [autoRefresh]);

  const startMonitoring = () => {
    if (intervalRef.current) return;

    setIsMonitoring(true);
    collectMetrics(); // Initial collection

    intervalRef.current = setInterval(() => {
      collectMetrics();
    }, 5000); // Collect every 5 seconds
  };

  const stopMonitoring = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsMonitoring(false);
  };

  const collectMetrics = async () => {
    try {
      const timestamp = Date.now();
      
      // Collect browser performance metrics
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const memory = (performance as any).memory;
      
      // Get Web Vitals
      const vitals = await getWebVitals();
      
      // Get resource metrics
      const resources = getResourceMetrics();
      
      // Get network metrics
      const network = await getNetworkMetrics();
      
      // Get error metrics
      const errors = getErrorMetrics();

      const newMetrics: PerformanceMetrics = {
        timestamp,
        memory: {
          used: memory ? memory.usedJSHeapSize : 0,
          total: memory ? memory.totalJSHeapSize : 0,
          percentage: memory ? (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100 : 0,
        },
        cpu: {
          usage: await getCPUUsage(),
          cores: navigator.hardwareConcurrency || 1,
        },
        network,
        vitals,
        resources,
        errors,
      };

      // Update metrics
      metricsRef.current = [...metricsRef.current.slice(-119), newMetrics]; // Keep last 120 points (10 minutes)
      setMetrics([...metricsRef.current]);
      setCurrentMetrics(newMetrics);

      // Check for alerts
      checkAlerts(newMetrics);

    } catch (error) {
      console.error('Failed to collect performance metrics:', error);
    }
  };

  const getWebVitals = async (): Promise<PerformanceMetrics['vitals']> => {
    return new Promise((resolve) => {
      const vitals = {
        lcp: 0,
        fid: 0,
        cls: 0,
        fcp: 0,
        ttfb: 0,
      };

      // Get LCP
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        vitals.lcp = lastEntry.startTime;
      }).observe({ entryTypes: ['largest-contentful-paint'] });

      // Get FID
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          vitals.fid = entry.processingStart - entry.startTime;
        });
      }).observe({ entryTypes: ['first-input'] });

      // Get CLS
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          if (!entry.hadRecentInput) {
            vitals.cls += entry.value;
          }
        });
      }).observe({ entryTypes: ['layout-shift'] });

      // Get FCP and TTFB from navigation timing
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigation) {
        vitals.fcp = navigation.responseStart - navigation.fetchStart;
        vitals.ttfb = navigation.responseStart - navigation.requestStart;
      }

      setTimeout(() => resolve(vitals), 100);
    });
  };

  const getResourceMetrics = (): PerformanceMetrics['resources'] => {
    const resources = performance.getEntriesByType('resource');
    
    return {
      scripts: resources.filter(r => r.name.includes('.js')).length,
      stylesheets: resources.filter(r => r.name.includes('.css')).length,
      images: resources.filter(r => /\.(jpg|jpeg|png|gif|webp|svg)/.test(r.name)).length,
      fonts: resources.filter(r => /\.(woff|woff2|ttf|otf)/.test(r.name)).length,
      total: resources.length,
    };
  };

  const getNetworkMetrics = async (): Promise<PerformanceMetrics['network']> => {
    try {
      const start = performance.now();
      await fetch('/api/health/ping', { method: 'HEAD' });
      const latency = performance.now() - start;

      return {
        latency,
        throughput: (navigator as any).connection ? (navigator as any).connection.downlink : 0,
        errors: 0, // This would be tracked separately
      };
    } catch (error) {
      return {
        latency: 9999,
        throughput: 0,
        errors: 1,
      };
    }
  };

  const getCPUUsage = async (): Promise<number> => {
    // Estimate CPU usage based on task timing
    const start = performance.now();
    let iterations = 0;
    const duration = 10; // 10ms test

    while (performance.now() - start < duration) {
      iterations++;
    }

    // Normalize to percentage (this is a rough estimate)
    const baseline = 100000; // Baseline iterations for 10ms
    return Math.min(100, Math.max(0, 100 - (iterations / baseline) * 100));
  };

  const getErrorMetrics = (): PerformanceMetrics['errors'] => {
    // This would integrate with your error tracking system
    const errorLogs = JSON.parse(localStorage.getItem('errorLogs') || '[]');
    const recentErrors = errorLogs.filter((log: any) => 
      Date.now() - log.timestamp < 60000 // Last minute
    );

    return {
      count: recentErrors.length,
      rate: (recentErrors.length / 60) * 100, // Errors per minute as percentage
    };
  };

  const checkAlerts = (metrics: PerformanceMetrics) => {
    const newAlerts: PerformanceAlert[] = [];

    // Memory alert
    if (metrics.memory.percentage > thresholds.memory) {
      newAlerts.push({
        id: `memory-${Date.now()}`,
        type: metrics.memory.percentage > 90 ? 'critical' : 'warning',
        metric: 'Memory Usage',
        value: metrics.memory.percentage,
        threshold: thresholds.memory,
        message: `Memory usage is ${metrics.memory.percentage.toFixed(1)}%`,
        timestamp: metrics.timestamp,
      });
    }

    // CPU alert
    if (metrics.cpu.usage > thresholds.cpu) {
      newAlerts.push({
        id: `cpu-${Date.now()}`,
        type: metrics.cpu.usage > 85 ? 'critical' : 'warning',
        metric: 'CPU Usage',
        value: metrics.cpu.usage,
        threshold: thresholds.cpu,
        message: `CPU usage is ${metrics.cpu.usage.toFixed(1)}%`,
        timestamp: metrics.timestamp,
      });
    }

    // Network latency alert
    if (metrics.network.latency > thresholds.latency) {
      newAlerts.push({
        id: `latency-${Date.now()}`,
        type: metrics.network.latency > 2000 ? 'critical' : 'warning',
        metric: 'Network Latency',
        value: metrics.network.latency,
        threshold: thresholds.latency,
        message: `Network latency is ${metrics.network.latency.toFixed(0)}ms`,
        timestamp: metrics.timestamp,
      });
    }

    // Web Vitals alerts
    if (metrics.vitals.lcp > thresholds.lcp) {
      newAlerts.push({
        id: `lcp-${Date.now()}`,
        type: 'warning',
        metric: 'Largest Contentful Paint',
        value: metrics.vitals.lcp,
        threshold: thresholds.lcp,
        message: `LCP is ${(metrics.vitals.lcp / 1000).toFixed(2)}s`,
        timestamp: metrics.timestamp,
      });
    }

    if (metrics.vitals.cls > thresholds.cls) {
      newAlerts.push({
        id: `cls-${Date.now()}`,
        type: 'warning',
        metric: 'Cumulative Layout Shift',
        value: metrics.vitals.cls,
        threshold: thresholds.cls,
        message: `CLS score is ${metrics.vitals.cls.toFixed(3)}`,
        timestamp: metrics.timestamp,
      });
    }

    // Error rate alert
    if (metrics.errors.rate > thresholds.errorRate) {
      newAlerts.push({
        id: `errors-${Date.now()}`,
        type: metrics.errors.rate > 10 ? 'critical' : 'error',
        metric: 'Error Rate',
        value: metrics.errors.rate,
        threshold: thresholds.errorRate,
        message: `Error rate is ${metrics.errors.rate.toFixed(1)}%`,
        timestamp: metrics.timestamp,
      });
    }

    if (newAlerts.length > 0) {
      setAlerts(prev => [...prev.slice(-19), ...newAlerts]); // Keep last 20 alerts
    }
  };

  const getChartData = (metricPath: string, label: string, color: string) => {
    const timeRange = selectedTimeRange === '1h' ? 60 : selectedTimeRange === '6h' ? 360 : 1440;
    const filteredMetrics = metrics.slice(-timeRange);

    return {
      labels: filteredMetrics.map(m => new Date(m.timestamp).toLocaleTimeString()),
      datasets: [{
        label,
        data: filteredMetrics.map(m => {
          const keys = metricPath.split('.');
          let value: any = m;
          for (const key of keys) {
            value = value?.[key];
          }
          return value || 0;
        }),
        borderColor: color,
        backgroundColor: color + '20',
        fill: true,
        tension: 0.4,
      }],
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  const getStatusColor = (value: number, threshold: number, reverse = false) => {
    const isGood = reverse ? value > threshold : value < threshold;
    return isGood ? 'text-green-600' : value < threshold * 1.5 ? 'text-yellow-600' : 'text-red-600';
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Performance Monitor</h2>
        <div className="flex items-center space-x-4">
          <select
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="1h">Last Hour</option>
            <option value="6h">Last 6 Hours</option>
            <option value="24h">Last 24 Hours</option>
          </select>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 rounded-md font-medium ${
              autoRefresh
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
            }`}
          >
            {autoRefresh ? 'Stop' : 'Start'} Monitoring
          </button>
          <button
            onClick={collectMetrics}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
          >
            Refresh Now
          </button>
        </div>
      </div>

      {/* Current Metrics Overview */}
      {currentMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Memory Usage</h3>
            <p className={`text-2xl font-bold ${getStatusColor(currentMetrics.memory.percentage, thresholds.memory)}`}>
              {currentMetrics.memory.percentage.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-500">
              {(currentMetrics.memory.used / 1024 / 1024).toFixed(1)}MB / {(currentMetrics.memory.total / 1024 / 1024).toFixed(1)}MB
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-gray-500 mb-1">CPU Usage</h3>
            <p className={`text-2xl font-bold ${getStatusColor(currentMetrics.cpu.usage, thresholds.cpu)}`}>
              {currentMetrics.cpu.usage.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-500">{currentMetrics.cpu.cores} cores</p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Network Latency</h3>
            <p className={`text-2xl font-bold ${getStatusColor(currentMetrics.network.latency, thresholds.latency)}`}>
              {currentMetrics.network.latency.toFixed(0)}ms
            </p>
            <p className="text-xs text-gray-500">
              {currentMetrics.network.throughput > 0 && `${currentMetrics.network.throughput}Mbps`}
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-gray-500 mb-1">Error Rate</h3>
            <p className={`text-2xl font-bold ${getStatusColor(currentMetrics.errors.rate, thresholds.errorRate)}`}>
              {currentMetrics.errors.rate.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-500">{currentMetrics.errors.count} errors/min</p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Recent Alerts</h3>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {alerts.slice(-5).reverse().map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded-md border-l-4 ${
                  alert.type === 'critical'
                    ? 'bg-red-50 border-red-500 text-red-800'
                    : alert.type === 'error'
                    ? 'bg-orange-50 border-orange-500 text-orange-800'
                    : 'bg-yellow-50 border-yellow-500 text-yellow-800'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{alert.metric}</p>
                    <p className="text-sm">{alert.message}</p>
                  </div>
                  <span className="text-xs">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Memory Usage Chart */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Memory Usage</h3>
          <div className="h-64">
            <Line
              data={getChartData('memory.percentage', 'Memory %', '#3B82F6')}
              options={chartOptions}
            />
          </div>
        </div>

        {/* Network Latency Chart */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Network Latency</h3>
          <div className="h-64">
            <Line
              data={getChartData('network.latency', 'Latency (ms)', '#10B981')}
              options={chartOptions}
            />
          </div>
        </div>

        {/* Web Vitals Chart */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Web Vitals</h3>
          <div className="h-64">
            <Line
              data={{
                labels: metrics.slice(-60).map(m => new Date(m.timestamp).toLocaleTimeString()),
                datasets: [
                  {
                    label: 'LCP (s)',
                    data: metrics.slice(-60).map(m => m.vitals.lcp / 1000),
                    borderColor: '#F59E0B',
                    backgroundColor: '#F59E0B20',
                    yAxisID: 'y',
                  },
                  {
                    label: 'CLS',
                    data: metrics.slice(-60).map(m => m.vitals.cls),
                    borderColor: '#EF4444',
                    backgroundColor: '#EF444420',
                    yAxisID: 'y1',
                  },
                ],
              }}
              options={{
                ...chartOptions,
                scales: {
                  y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                  },
                  y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    grid: {
                      drawOnChartArea: false,
                    },
                  },
                },
              }}
            />
          </div>
        </div>

        {/* Resource Usage Chart */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Resource Usage</h3>
          <div className="h-64">
            {currentMetrics && (
              <Doughnut
                data={{
                  labels: ['Scripts', 'Stylesheets', 'Images', 'Fonts', 'Other'],
                  datasets: [{
                    data: [
                      currentMetrics.resources.scripts,
                      currentMetrics.resources.stylesheets,
                      currentMetrics.resources.images,
                      currentMetrics.resources.fonts,
                      currentMetrics.resources.total - 
                      currentMetrics.resources.scripts - 
                      currentMetrics.resources.stylesheets - 
                      currentMetrics.resources.images - 
                      currentMetrics.resources.fonts,
                    ],
                    backgroundColor: [
                      '#3B82F6',
                      '#10B981',
                      '#F59E0B',
                      '#EF4444',
                      '#8B5CF6',
                    ],
                  }],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                    },
                  },
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="mt-6 flex items-center justify-center">
        <div className={`flex items-center space-x-2 px-4 py-2 rounded-full ${
          isMonitoring ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            isMonitoring ? 'bg-green-500 animate-pulse' : 'bg-gray-500'
          }`}></div>
          <span className="text-sm font-medium">
            {isMonitoring ? 'Monitoring Active' : 'Monitoring Stopped'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PerformanceMonitor;