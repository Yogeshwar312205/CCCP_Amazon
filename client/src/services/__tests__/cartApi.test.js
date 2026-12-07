import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cartApi } from '../cartApi';
import api from '../api';

vi.mock('../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('cartApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCart', () => {
    it('should fetch user cart', async () => {
      const mockCart = {
        data: {
          items: [{ id: 1, productId: 100, quantity: 2 }],
          totalItems: 2,
          subtotal: 100,
        },
      };

      api.get.mockResolvedValue(mockCart);

      const result = await cartApi.getCart();

      expect(api.get).toHaveBeenCalledWith('/cart');
      expect(result).toEqual(mockCart.data);
    });
  });

  describe('addItem', () => {
    it('should add item to cart', async () => {
      const mockResponse = {
        data: {
          items: [{ id: 1, productId: 100, quantity: 1 }],
        },
      };

      api.post.mockResolvedValue(mockResponse);

      const itemData = { productId: 100, quantity: 1 };
      const result = await cartApi.addItem(itemData);

      expect(api.post).toHaveBeenCalledWith('/cart/items', itemData);
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('updateQuantity', () => {
    it('should update item quantity', async () => {
      const mockResponse = {
        data: {
          items: [{ id: 1, productId: 100, quantity: 5 }],
        },
      };

      api.put.mockResolvedValue(mockResponse);

      const result = await cartApi.updateQuantity(1, 5);

      expect(api.put).toHaveBeenCalledWith('/cart/items/1', { quantity: 5 });
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', async () => {
      const mockResponse = {
        data: { items: [] },
      };

      api.delete.mockResolvedValue(mockResponse);

      const result = await cartApi.removeItem(1);

      expect(api.delete).toHaveBeenCalledWith('/cart/items/1');
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('clearCart', () => {
    it('should clear entire cart', async () => {
      const mockResponse = {
        data: { items: [], totalItems: 0, subtotal: 0 },
      };

      api.delete.mockResolvedValue(mockResponse);

      const result = await cartApi.clearCart();

      expect(api.delete).toHaveBeenCalledWith('/cart');
      expect(result).toEqual(mockResponse.data);
    });
  });
});
