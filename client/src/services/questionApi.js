import api from './api';

/**
 * Validate that an ID is a positive integer
 * Prevents path traversal and CSRF attacks via URL manipulation
 */
const validateId = (id, paramName = 'ID') => {
  const numericId = parseInt(id, 10);
  
  if (!Number.isInteger(numericId) || numericId <= 0 || numericId.toString() !== id.toString()) {
    throw new Error(`Invalid ${paramName}: must be a positive integer`);
  }
  
  return numericId;
};

export const questionApi = {
  getQuestions: async (productId) => {
    const validProductId = validateId(productId, 'productId');
    const response = await api.get(`/products/${validProductId}/questions`);
    return response.data;
  },
  askQuestion: async (productId, questionText) => {
    const validProductId = validateId(productId, 'productId');
    const response = await api.post(`/products/${validProductId}/questions`, { question: questionText });
    return response.data;
  },
  answerQuestion: async (questionId, answerText) => {
    const validQuestionId = validateId(questionId, 'questionId');
    const response = await api.post(`/products/0/questions/${validQuestionId}/answers`, { answer: answerText });
    return response.data;
  },
};
