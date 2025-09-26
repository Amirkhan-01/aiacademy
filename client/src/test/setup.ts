/**
 * Test Setup Configuration
 * Global test utilities and configuration for Vitest
 */

import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, afterAll, vi, expect } from 'vitest';

// Cleanup after each test case
afterEach(() => {
  cleanup();
});

// Mock environment variables
beforeAll(() => {
  // Mock environment variables
  vi.stubEnv('VITE_API_URL', 'http://localhost:3001');
  vi.stubEnv('VITE_APP_NAME', 'AI Academy');
  vi.stubEnv('VITE_APP_VERSION', '1.0.0');
  vi.stubEnv('VITE_DEBUG', 'false');
  
  // Mock localStorage
  const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    length: 0,
    key: vi.fn(),
  };
  vi.stubGlobal('localStorage', localStorageMock);
  
  // Mock sessionStorage
  const sessionStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    length: 0,
    key: vi.fn(),
  };
  vi.stubGlobal('sessionStorage', sessionStorageMock);
  
  // Mock fetch
  global.fetch = vi.fn();
  
  // Mock IntersectionObserver
  global.IntersectionObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));
  
  // Mock ResizeObserver
  global.ResizeObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));
  
  // Mock matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  
  // Mock performance.memory for Chrome-specific features
  Object.defineProperty(performance, 'memory', {
    writable: true,
    value: {
      usedJSHeapSize: 10000000,
      totalJSHeapSize: 15000000,
      jsHeapSizeLimit: 100000000,
    },
  });
  
  // Mock performance.getEntriesByType
  vi.spyOn(performance, 'getEntriesByType').mockImplementation((type) => {
    if (type === 'navigation') {
      return [{
        fetchStart: 0,
        loadEventEnd: 1000,
        domContentLoadedEventEnd: 800,
        responseStart: 200,
      }] as any[];
    }
    return [];
  });
  
  // Mock performance.getEntriesByName
  vi.spyOn(performance, 'getEntriesByName').mockImplementation((name) => {
    if (name === 'first-paint') {
      return [{ startTime: 500 }] as any[];
    }
    return [];
  });
  
  // Mock navigator.onLine
  Object.defineProperty(navigator, 'onLine', {
    writable: true,
    value: true,
  });
  
  // Mock console methods to reduce noise in tests
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// Global test utilities
export const createMockResponse = (data: any, status = 200) => {
  return Promise.resolve({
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
  } as Response);
};

export const mockFetch = (data: any, status = 200) => {
  (global.fetch as any).mockResolvedValueOnce(createMockResponse(data, status));
};

export const mockFetchError = (error: string) => {
  (global.fetch as any).mockRejectedValueOnce(new Error(error));
};

export const waitFor = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Custom matchers
declare global {
  namespace Vi {
    interface JestAssertion<T = any> {
      toBeHealthy(): T;
      toHaveWarnings(): T;
      toBeCritical(): T;
    }
  }
}

// Health check specific matchers
expect.extend({
  toBeHealthy(received) {
    const pass = received?.status === 'healthy' || received?.status === 'pass';
    return {
      message: () => `expected health status to be healthy, received ${received?.status}`,
      pass,
    };
  },
  toHaveWarnings(received) {
    const pass = received?.status === 'warning' || received?.status === 'warn';
    return {
      message: () => `expected health status to have warnings, received ${received?.status}`,
      pass,
    };
  },
  toBeCritical(received) {
    const pass = received?.status === 'critical' || received?.status === 'fail';
    return {
      message: () => `expected health status to be critical, received ${received?.status}`,
      pass,
    };
  },
});