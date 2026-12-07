const jwt = require('jsonwebtoken');
const authenticate = require('../auth.middleware');
const { User } = require('../../models');

jest.mock('jsonwebtoken');
jest.mock('../../models', () => ({
  User: {
    findByPk: jest.fn(),
  },
}));

describe('Authentication Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    next = jest.fn();

    jest.clearAllMocks();
  });

  it('should reject requests without authorization header', async () => {
    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Authentication required. No token provided.',
      error: { code: 'UNAUTHORIZED' },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject requests without Bearer prefix', async () => {
    req.headers.authorization = 'Basic some-token';

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Authentication required. No token provided.',
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('should reject invalid JWT tokens', async () => {
    req.headers.authorization = 'Bearer invalid-token';
    jwt.verify.mockImplementation(() => {
      throw new Error('Invalid token');
    });

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid or expired token',
      error: { code: 'INVALID_TOKEN' },
    });
  });

  it('should reject tokens for inactive users', async () => {
    req.headers.authorization = 'Bearer valid-token';
    jwt.verify.mockReturnValue({ id: 1 });
    User.findByPk.mockResolvedValue({
      id: 1,
      email: 'test@example.com',
      isActive: false,
    });

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'User account is inactive or no longer exists.',
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('should reject tokens for non-existent users', async () => {
    req.headers.authorization = 'Bearer valid-token';
    jwt.verify.mockReturnValue({ id: 999 });
    User.findByPk.mockResolvedValue(null);

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'User account is inactive or no longer exists.',
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('should authenticate valid requests and attach user to req', async () => {
    const mockUser = {
      id: 1,
      email: 'test@example.com',
      isActive: true,
      role: 'customer',
    };

    req.headers.authorization = 'Bearer valid-token';
    jwt.verify.mockReturnValue({ id: 1 });
    User.findByPk.mockResolvedValue(mockUser);

    await authenticate(req, res, next);

    expect(jwt.verify).toHaveBeenCalledWith('valid-token', expect.any(String));
    expect(User.findByPk).toHaveBeenCalledWith(1, {
      attributes: { exclude: ['password'] },
    });
    expect(req.user).toEqual(mockUser);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should handle expired tokens', async () => {
    req.headers.authorization = 'Bearer expired-token';
    jwt.verify.mockImplementation(() => {
      const error = new Error('jwt expired');
      error.name = 'TokenExpiredError';
      throw error;
    });

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid or expired token',
      error: { code: 'INVALID_TOKEN' },
    });
  });

  it('should extract user ID from token payload', async () => {
    const mockUser = {
      id: 42,
      email: 'user42@example.com',
      isActive: true,
    };

    req.headers.authorization = 'Bearer token-for-user-42';
    jwt.verify.mockReturnValue({ id: 42 });
    User.findByPk.mockResolvedValue(mockUser);

    await authenticate(req, res, next);

    expect(User.findByPk).toHaveBeenCalledWith(42, expect.any(Object));
    expect(req.user.id).toBe(42);
  });
});
