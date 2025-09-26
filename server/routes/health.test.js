/**
 * Health Routes Tests
 * Comprehensive test suite for backend health monitoring endpoints
 */

const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs').promises;
const os = require('os');
const healthRoutes = require('./health');

// Create test app
const app = express();
app.use(express.json());
app.use('/health', healthRoutes);

// Mock dependencies
jest.mock('mongoose');
jest.mock('fs', () => ({
  promises: {
    access: jest.fn(),
    stat: jest.fn(),
    readdir: jest.fn(),
  }
}));
jest.mock('os');

describe('Health Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mocks for successful scenarios
    mongoose.connection.readyState = 1; // Connected
    os.totalmem.mockReturnValue(8589934592); // 8GB
    os.freemem.mockReturnValue(4294967296); // 4GB
    os.loadavg.mockReturnValue([0.5, 0.7, 0.8]);
    os.uptime.mockReturnValue(86400); // 1 day
    process.uptime = jest.fn().mockReturnValue(3600); // 1 hour
    
    fs.access.mockResolvedValue();
    fs.stat.mockResolvedValue({ size: 1024 });
    fs.readdir.mockResolvedValue(['file1.txt', 'file2.txt']);
  });

  describe('GET /health', () => {
    it('should return basic health status when healthy', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'healthy',
        timestamp: expect.any(String),
        uptime: expect.any(Number),
        environment: process.env.NODE_ENV || 'development',
      });
    });

    it('should return cached result on subsequent calls', async () => {
      // First call
      const response1 = await request(app)
        .get('/health')
        .expect(200);

      // Second call (should be cached)
      const response2 = await request(app)
        .get('/health')
        .expect(200);

      expect(response1.body.timestamp).toBe(response2.body.timestamp);
    });

    it('should return unhealthy status when database is disconnected', async () => {
      mongoose.connection.readyState = 0; // Disconnected

      const response = await request(app)
        .get('/health')
        .expect(503);

      expect(response.body.status).toBe('unhealthy');
      expect(response.body.issues).toContain('Database disconnected');
    });

    it('should return unhealthy status when memory usage is high', async () => {
      os.totalmem.mockReturnValue(8589934592); // 8GB
      os.freemem.mockReturnValue(429496729); // 400MB (95% usage)

      const response = await request(app)
        .get('/health')
        .expect(503);

      expect(response.body.status).toBe('unhealthy');
      expect(response.body.issues).toContain('High memory usage');
    });

    it('should return unhealthy status when CPU load is high', async () => {
      os.loadavg.mockReturnValue([8.0, 8.5, 9.0]); // High load

      const response = await request(app)
        .get('/health')
        .expect(503);

      expect(response.body.status).toBe('unhealthy');
      expect(response.body.issues).toContain('High CPU load');
    });
  });

  describe('GET /health/detailed', () => {
    it('should return detailed health information', async () => {
      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'healthy',
        timestamp: expect.any(String),
        checks: {
          database: expect.objectContaining({
            status: expect.any(String),
            message: expect.any(String),
          }),
          memory: expect.objectContaining({
            status: expect.any(String),
            usage: expect.any(Object),
          }),
          cpu: expect.objectContaining({
            status: expect.any(String),
            load: expect.any(Array),
          }),
          disk: expect.objectContaining({
            status: expect.any(String),
          }),
          network: expect.objectContaining({
            status: expect.any(String),
          }),
          environment: expect.objectContaining({
            status: expect.any(String),
            variables: expect.any(Object),
          }),
        },
        overall: expect.objectContaining({
          score: expect.any(Number),
          message: expect.any(String),
        }),
      });
    });

    it('should include memory usage details', async () => {
      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.memory.usage).toMatchObject({
        total: expect.any(Number),
        free: expect.any(Number),
        used: expect.any(Number),
        percentage: expect.any(Number),
      });
    });

    it('should include CPU load information', async () => {
      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.cpu.load).toHaveLength(3);
      expect(response.body.checks.cpu.cores).toBeGreaterThan(0);
    });

    it('should check environment variables', async () => {
      process.env.NODE_ENV = 'test';
      process.env.PORT = '3000';

      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.environment.variables).toMatchObject({
        NODE_ENV: 'test',
        PORT: '3000',
      });
    });

    it('should detect missing critical environment variables', async () => {
      delete process.env.NODE_ENV;

      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.environment.status).toBe('warn');
      expect(response.body.checks.environment.message).toContain('Missing environment variables');
    });
  });

  describe('GET /health/metrics', () => {
    it('should return performance metrics', async () => {
      const response = await request(app)
        .get('/health/metrics')
        .expect(200);

      expect(response.body).toMatchObject({
        timestamp: expect.any(String),
        metrics: {
          uptime: {
            system: expect.any(Number),
            process: expect.any(Number),
          },
          memory: {
            system: expect.any(Object),
            process: expect.any(Object),
          },
          cpu: {
            load: expect.any(Array),
            cores: expect.any(Number),
          },
          database: {
            status: expect.any(String),
            connections: expect.any(Number),
          },
          requests: {
            total: expect.any(Number),
            active: expect.any(Number),
          },
        },
      });
    });

    it('should include process memory details', async () => {
      const response = await request(app)
        .get('/health/metrics')
        .expect(200);

      expect(response.body.metrics.memory.process).toMatchObject({
        rss: expect.any(Number),
        heapTotal: expect.any(Number),
        heapUsed: expect.any(Number),
        external: expect.any(Number),
      });
    });

    it('should track request metrics', async () => {
      // Make a few requests to increment counters
      await request(app).get('/health/metrics');
      await request(app).get('/health/metrics');

      const response = await request(app)
        .get('/health/metrics')
        .expect(200);

      expect(response.body.metrics.requests.total).toBeGreaterThan(0);
    });
  });

  describe('POST /health/test/:component', () => {
    it('should test database component', async () => {
      const response = await request(app)
        .post('/health/test/database')
        .expect(200);

      expect(response.body).toMatchObject({
        component: 'database',
        status: expect.any(String),
        message: expect.any(String),
        timestamp: expect.any(String),
      });
    });

    it('should test memory component', async () => {
      const response = await request(app)
        .post('/health/test/memory')
        .expect(200);

      expect(response.body.component).toBe('memory');
      expect(response.body.details).toMatchObject({
        usage: expect.any(Object),
        thresholds: expect.any(Object),
      });
    });

    it('should test disk component', async () => {
      const response = await request(app)
        .post('/health/test/disk')
        .expect(200);

      expect(response.body.component).toBe('disk');
    });

    it('should test network component', async () => {
      const response = await request(app)
        .post('/health/test/network')
        .expect(200);

      expect(response.body.component).toBe('network');
    });

    it('should test filesystem component', async () => {
      const response = await request(app)
        .post('/health/test/filesystem')
        .expect(200);

      expect(response.body.component).toBe('filesystem');
    });

    it('should test dependencies component', async () => {
      const response = await request(app)
        .post('/health/test/dependencies')
        .expect(200);

      expect(response.body.component).toBe('dependencies');
      expect(response.body.details).toMatchObject({
        packages: expect.any(Object),
      });
    });

    it('should return 400 for invalid component', async () => {
      const response = await request(app)
        .post('/health/test/invalid')
        .expect(400);

      expect(response.body.error).toContain('Invalid component');
    });

    it('should handle component test failures', async () => {
      mongoose.connection.readyState = 0; // Disconnected

      const response = await request(app)
        .post('/health/test/database')
        .expect(200);

      expect(response.body.status).toBe('fail');
      expect(response.body.message).toContain('disconnected');
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors', async () => {
      mongoose.connection.readyState = 3; // Disconnecting

      const response = await request(app)
        .get('/health')
        .expect(503);

      expect(response.body.status).toBe('unhealthy');
    });

    it('should handle filesystem access errors', async () => {
      fs.access.mockRejectedValue(new Error('Permission denied'));

      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.disk.status).toBe('fail');
    });

    it('should handle missing package.json', async () => {
      fs.access.mockRejectedValue(new Error('File not found'));

      const response = await request(app)
        .post('/health/test/dependencies')
        .expect(200);

      expect(response.body.status).toBe('warn');
      expect(response.body.message).toContain('package.json not found');
    });

    it('should handle system resource errors gracefully', async () => {
      os.totalmem.mockImplementation(() => {
        throw new Error('System error');
      });

      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.memory.status).toBe('fail');
    });
  });

  describe('Performance', () => {
    it('should respond quickly to basic health checks', async () => {
      const start = Date.now();
      
      await request(app)
        .get('/health')
        .expect(200);
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // Should respond in under 100ms
    });

    it('should cache results to improve performance', async () => {
      // First request
      const start1 = Date.now();
      await request(app).get('/health');
      const duration1 = Date.now() - start1;

      // Second request (cached)
      const start2 = Date.now();
      await request(app).get('/health');
      const duration2 = Date.now() - start2;

      expect(duration2).toBeLessThan(duration1);
    });
  });

  describe('Security', () => {
    it('should not expose sensitive information', async () => {
      process.env.SECRET_KEY = 'super-secret';
      process.env.DATABASE_PASSWORD = 'password123';

      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      const responseStr = JSON.stringify(response.body);
      expect(responseStr).not.toContain('super-secret');
      expect(responseStr).not.toContain('password123');
    });

    it('should sanitize environment variables', async () => {
      process.env.API_KEY = 'secret-api-key';

      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.checks.environment.variables.API_KEY).toBe('[REDACTED]');
    });
  });

  describe('Monitoring Integration', () => {
    it('should provide metrics in a format suitable for monitoring tools', async () => {
      const response = await request(app)
        .get('/health/metrics')
        .expect(200);

      // Check that metrics are in a structured format
      expect(response.body.metrics).toBeDefined();
      expect(typeof response.body.metrics.uptime.system).toBe('number');
      expect(typeof response.body.metrics.memory.system.total).toBe('number');
      expect(Array.isArray(response.body.metrics.cpu.load)).toBe(true);
    });

    it('should include health score for alerting', async () => {
      const response = await request(app)
        .get('/health/detailed')
        .expect(200);

      expect(response.body.overall.score).toBeGreaterThanOrEqual(0);
      expect(response.body.overall.score).toBeLessThanOrEqual(100);
    });
  });
});