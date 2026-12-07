import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authApi } from '../authApi';
import api from '../api';

vi.mock('../api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

describe('authApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            user: { id: 1, email: 'newuser@example.com' },
            token: 'jwt-token',
          },
        },
      };

      api.post.mockResolvedValue(mockResponse);

      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'newuser@example.com',
        password: 'Password123',
      };

      const result = await authApi.register(userData);

      expect(api.post).toHaveBeenCalledWith('/auth/register', userData);
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle registration errors', async () => {
      api.post.mockRejectedValue(new Error('Email already exists'));

      await expect(
        authApi.register({ email: 'existing@example.com' })
      ).rejects.toThrow('Email already exists');
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            user: { id: 1, email: 'user@example.com' },
            token: 'jwt-token',
          },
        },
      };

      api.post.mockResolvedValue(mockResponse);

      const credentials = {
        email: 'user@example.com',
        password: 'password123',
      };

      const result = await authApi.login(credentials);

      expect(api.post).toHaveBeenCalledWith('/auth/login', credentials);
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle invalid credentials', async () => {
      api.post.mockRejectedValue(new Error('Invalid credentials'));

      await expect(
        authApi.login({ email: 'wrong@example.com', password: 'wrong' })
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('getMe', () => {
    it('should fetch current user profile', async () => {
      const mockResponse = {
        data: {
          success: true,
          data: {
            user: { id: 1, email: 'user@example.com', firstName: 'John' },
          },
        },
      };

      api.get.mockResolvedValue(mockResponse);

      const result = await authApi.getMe();

      expect(api.get).toHaveBeenCalledWith('/auth/me');
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle unauthorized access', async () => {
      api.get.mockRejectedValue(new Error('Unauthorized'));

      await expect(authApi.getMe()).rejects.toThrow('Unauthorized');
    });
  });
});
