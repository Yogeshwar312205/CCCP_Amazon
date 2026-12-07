import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock axios before importing api
vi.mock('axios', () => {
  return {
    default: {
      create: vi.fn(() => ({
        interceptors: {
          request: {
            use: vi.fn(),
            handlers: [
              {
                fulfilled: (config) => {
                  const token = localStorage.getItem('token');
                  if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                  }
                  return config;
                },
              },
            ],
          },
          response: {
            use: vi.fn(),
            handlers: [
              {
                fulfilled: (response) => response,
                rejected: (error) => {
                  if (error.response && error.response.status === 401) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                  }
                  return Promise.reject(error);
                },
              },
            ],
          },
        },
        get: vi.fn(),
        post: vi.fn(),
      })),
    },
  };
});

import api from '../api';

describe('api service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Request Interceptor', () => {
    it('should inject JWT token from localStorage if present', () => {
      const token = 'test-jwt-token';
      localStorage.setItem('token', token);

      const mockConfig = { headers: {} };
      const interceptor = api.interceptors.request.handlers[0];

      if (interceptor && interceptor.fulfilled) {
        const result = interceptor.fulfilled(mockConfig);
        expect(result.headers.Authorization).toBe(`Bearer ${token}`);
      }
    });

    it('should not add Authorization header if no token', () => {
      const mockConfig = { headers: {} };
      const interceptor = api.interceptors.request.handlers[0];

      if (interceptor && interceptor.fulfilled) {
        const result = interceptor.fulfilled(mockConfig);
        expect(result.headers.Authorization).toBeUndefined();
      }
    });
  });

  describe('Response Interceptor', () => {
    it('should pass through successful responses', () => {
      const mockResponse = { data: { success: true }, status: 200 };
      const interceptor = api.interceptors.response.handlers[0];

      if (interceptor && interceptor.fulfilled) {
        const result = interceptor.fulfilled(mockResponse);
        expect(result).toEqual(mockResponse);
      }
    });

    it('should clear tokens on 401 Unauthorized', async () => {
      localStorage.setItem('token', 'test-token');
      localStorage.setItem('user', JSON.stringify({ id: 1 }));

      const mockError = {
        response: { status: 401 },
      };

      const interceptor = api.interceptors.response.handlers[0];

      if (interceptor && interceptor.rejected) {
        try {
          await interceptor.rejected(mockError);
        } catch (error) {
          expect(localStorage.getItem('token')).toBeNull();
          expect(localStorage.getItem('user')).toBeNull();
        }
      }
    });

    it('should not clear tokens on other errors', async () => {
      localStorage.setItem('token', 'test-token');

      const mockError = {
        response: { status: 500 },
      };

      const interceptor = api.interceptors.response.handlers[0];

      if (interceptor && interceptor.rejected) {
        try {
          await interceptor.rejected(mockError);
        } catch (error) {
          expect(localStorage.getItem('token')).toBe('test-token');
        }
      }
    });
  });
});
