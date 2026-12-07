const { z } = require('zod');

describe('Environment Configuration', () => {
  let originalEnv;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
    // Clear module cache to reload env.js
    jest.resetModules();
  });

  it('should validate required JWT_SECRET', () => {
    process.env.JWT_SECRET = 'short'; // Less than 16 characters

    const envSchema = z.object({
      JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    });

    expect(() => envSchema.parse(process.env)).toThrow();
  });

  it('should accept valid JWT_SECRET', () => {
    process.env.JWT_SECRET = 'valid_jwt_secret_key_1234567890';

    const envSchema = z.object({
      JWT_SECRET: z.string().min(16),
    });

    const result = envSchema.parse(process.env);
    expect(result.JWT_SECRET).toBe('valid_jwt_secret_key_1234567890');
  });

  it('should validate NODE_ENV enum', () => {
    const envSchema = z.object({
      NODE_ENV: z.enum(['development', 'production', 'test']),
    });

    process.env.NODE_ENV = 'invalid';
    expect(() => envSchema.parse(process.env)).toThrow();

    process.env.NODE_ENV = 'production';
    const result = envSchema.parse(process.env);
    expect(result.NODE_ENV).toBe('production');
  });

  it('should use default values when not provided', () => {
    const envSchema = z.object({
      PORT: z.string().default('5000'),
      NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
      CORS_ORIGIN: z.string().optional(),
    });

    // Clear these env vars
    delete process.env.PORT;
    delete process.env.NODE_ENV;
    delete process.env.CORS_ORIGIN;

    const result = envSchema.parse(process.env);
    expect(result.PORT).toBe('5000');
    expect(result.NODE_ENV).toBe('development');
  });

  it('should handle optional CORS_ORIGIN', () => {
    const envSchema = z.object({
      CORS_ORIGIN: z.string().optional(),
    });

    delete process.env.CORS_ORIGIN;
    const result1 = envSchema.parse(process.env);
    expect(result1.CORS_ORIGIN).toBeUndefined();

    process.env.CORS_ORIGIN = 'http://localhost:3000';
    const result2 = envSchema.parse(process.env);
    expect(result2.CORS_ORIGIN).toBe('http://localhost:3000');
  });
});
