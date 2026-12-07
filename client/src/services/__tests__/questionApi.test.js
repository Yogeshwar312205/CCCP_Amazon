import { describe, it, expect, vi, beforeEach } from 'vitest';
import { questionApi } from '../questionApi';
import api from '../api';

// Mock the api module
vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('questionApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Input Validation - Security Tests', () => {
    it('should accept valid positive integer productId', async () => {
      const mockResponse = { data: { questions: [] } };
      api.get.mockResolvedValue(mockResponse);

      await questionApi.getQuestions(123);

      expect(api.get).toHaveBeenCalledWith('/products/123/questions');
    });

    it('should accept string representation of positive integer', async () => {
      const mockResponse = { data: { questions: [] } };
      api.get.mockResolvedValue(mockResponse);

      await questionApi.getQuestions('456');

      expect(api.get).toHaveBeenCalledWith('/products/456/questions');
    });

    it('should reject path traversal attempt with ../', () => {
      expect(() => questionApi.getQuestions('../admin')).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject path traversal with ../../', () => {
      expect(() => questionApi.getQuestions('../../secret')).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject negative numbers', () => {
      expect(() => questionApi.getQuestions(-1)).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject zero', () => {
      expect(() => questionApi.getQuestions(0)).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject floating point numbers', () => {
      expect(() => questionApi.getQuestions(1.5)).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject hexadecimal notation', () => {
      expect(() => questionApi.getQuestions('0x1234')).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject octal notation', () => {
      expect(() => questionApi.getQuestions('0o777')).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject SQL injection attempt', () => {
      expect(() => questionApi.getQuestions("1; DROP TABLE products--")).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject non-numeric string', () => {
      expect(() => questionApi.getQuestions('abc')).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject undefined', () => {
      expect(() => questionApi.getQuestions(undefined)).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });

    it('should reject null', () => {
      expect(() => questionApi.getQuestions(null)).rejects.toThrow(
        'Invalid productId: must be a positive integer'
      );
    });
  });

  describe('getQuestions', () => {
    it('should fetch questions for a valid product', async () => {
      const mockQuestions = {
        data: {
          questions: [
            { id: 1, question: 'Is this waterproof?', answer: 'Yes' },
          ],
        },
      };
      api.get.mockResolvedValue(mockQuestions);

      const result = await questionApi.getQuestions(100);

      expect(api.get).toHaveBeenCalledWith('/products/100/questions');
      expect(result).toEqual(mockQuestions.data);
    });

    it('should handle API errors gracefully', async () => {
      api.get.mockRejectedValue(new Error('Network error'));

      await expect(questionApi.getQuestions(100)).rejects.toThrow('Network error');
    });
  });

  describe('askQuestion', () => {
    it('should post a new question with valid productId', async () => {
      const mockResponse = { data: { success: true, questionId: 42 } };
      api.post.mockResolvedValue(mockResponse);

      const result = await questionApi.askQuestion(100, 'Is this durable?');

      expect(api.post).toHaveBeenCalledWith('/products/100/questions', {
        question: 'Is this durable?',
      });
      expect(result).toEqual(mockResponse.data);
    });

    it('should reject invalid productId when asking question', () => {
      expect(() =>
        questionApi.askQuestion('../admin', 'malicious')
      ).rejects.toThrow('Invalid productId: must be a positive integer');
    });
  });

  describe('answerQuestion', () => {
    it('should post an answer with valid questionId', async () => {
      const mockResponse = { data: { success: true } };
      api.post.mockResolvedValue(mockResponse);

      const result = await questionApi.answerQuestion(42, 'Yes, it is durable.');

      expect(api.post).toHaveBeenCalledWith('/products/0/questions/42/answers', {
        answer: 'Yes, it is durable.',
      });
      expect(result).toEqual(mockResponse.data);
    });

    it('should reject invalid questionId when answering', () => {
      expect(() =>
        questionApi.answerQuestion('../../users', 'malicious')
      ).rejects.toThrow('Invalid questionId: must be a positive integer');
    });

    it('should validate questionId is positive', () => {
      expect(() =>
        questionApi.answerQuestion(-5, 'answer')
      ).rejects.toThrow('Invalid questionId: must be a positive integer');
    });
  });
});
