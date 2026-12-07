const errorHandler = require('../error.middleware');

// Mock logger to prevent console noise
jest.mock('../../../config/logger', () => ({
  error: jest.fn(),
}));

describe('Error Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      path: '/api/test',
      method: 'GET',
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    next = jest.fn();
  });

  it('should handle errors with status code', () => {
    const error = new Error('Not found');
    error.statusCode = 404;
    error.code = 'NOT_FOUND';

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    
    // Verify response structure (stack trace included in non-production)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Not found',
        error: expect.objectContaining({
          code: 'NOT_FOUND',
        }),
      })
    );
    
    // Verify stack trace is included (NODE_ENV=test, not production)
    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.error.stack).toBeDefined();
  });

  it('should default to 500 status code', () => {
    const error = new Error('Something went wrong');

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Something went wrong',
        error: expect.objectContaining({
          code: 'INTERNAL_SERVER_ERROR',
        }),
      })
    );
    
    // Stack trace included in non-production
    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.error.stack).toBeDefined();
  });

  it('should include stack trace in non-production environment', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const error = new Error('Test error');
    error.stack = 'Error: Test error\n    at <stack trace>';

    errorHandler(error, req, res, next);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          stack: expect.any(String),
        }),
      })
    );

    process.env.NODE_ENV = originalEnv;
  });

  it('should NOT include stack trace in production', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const error = new Error('Production error');
    error.stack = 'Error stack trace';

    errorHandler(error, req, res, next);

    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.error.stack).toBeUndefined();

    process.env.NODE_ENV = originalEnv;
  });

  it('should handle errors without custom code', () => {
    const error = new Error('Generic error');
    error.statusCode = 400;

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Generic error',
        error: expect.objectContaining({
          code: 'INTERNAL_SERVER_ERROR',
        }),
      })
    );
  });

  it('should handle errors with custom properties', () => {
    const error = new Error('Validation failed');
    error.statusCode = 422;
    error.code = 'VALIDATION_ERROR';

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Validation failed',
        error: expect.objectContaining({
          code: 'VALIDATION_ERROR',
        }),
      })
    );
  });
});
