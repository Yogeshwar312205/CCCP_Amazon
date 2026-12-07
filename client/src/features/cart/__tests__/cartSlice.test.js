import { describe, it, expect, beforeEach } from 'vitest';
import cartReducer, { clearCartError } from '../cartSlice';

describe('cartSlice', () => {
  let initialState;

  beforeEach(() => {
    initialState = {
      items: [],
      totalItems: 0,
      subtotal: 0,
      loading: false,
      error: null,
    };
  });

  it('should return initial state', () => {
    const state = cartReducer(undefined, { type: 'unknown' });

    expect(state).toEqual(initialState);
  });

  it('should handle clearCartError', () => {
    const stateWithError = {
      ...initialState,
      error: 'Some error',
    };

    const nextState = cartReducer(stateWithError, clearCartError());

    expect(nextState.error).toBeNull();
  });

  describe('fetchCart', () => {
    it('should set loading on pending', () => {
      const action = { type: 'cart/fetchCart/pending' };
      const state = cartReducer(initialState, action);

      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('should update cart on fulfilled', () => {
      const mockCartData = {
        items: [{ id: 1, productId: 100, quantity: 2, price: 50 }],
        totalItems: 2,
        subtotal: 100,
      };

      const action = {
        type: 'cart/fetchCart/fulfilled',
        payload: mockCartData,
      };

      const state = cartReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.items).toEqual(mockCartData.items);
      expect(state.totalItems).toBe(2);
      expect(state.subtotal).toBe(100);
    });

    it('should set error on rejected', () => {
      const action = {
        type: 'cart/fetchCart/rejected',
        payload: 'Failed to fetch cart',
      };

      const state = cartReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe('Failed to fetch cart');
    });
  });

  describe('addToCart', () => {
    it('should set loading on pending', () => {
      const action = { type: 'cart/addToCart/pending' };
      const state = cartReducer(initialState, action);

      expect(state.loading).toBe(true);
    });

    it('should update cart after adding item', () => {
      const mockCartData = {
        items: [
          { id: 1, productId: 100, quantity: 1, price: 50 },
          { id: 2, productId: 200, quantity: 1, price: 75 },
        ],
        totalItems: 2,
        subtotal: 125,
      };

      const action = {
        type: 'cart/addToCart/fulfilled',
        payload: mockCartData,
      };

      const state = cartReducer(initialState, action);

      expect(state.items.length).toBe(2);
      expect(state.totalItems).toBe(2);
      expect(state.subtotal).toBe(125);
    });
  });

  describe('updateCartQuantity', () => {
    it('should update cart after quantity change', () => {
      const existingState = {
        ...initialState,
        items: [{ id: 1, productId: 100, quantity: 1, price: 50 }],
        totalItems: 1,
        subtotal: 50,
      };

      const mockCartData = {
        items: [{ id: 1, productId: 100, quantity: 3, price: 50 }],
        totalItems: 3,
        subtotal: 150,
      };

      const action = {
        type: 'cart/updateQuantity/fulfilled',
        payload: mockCartData,
      };

      const state = cartReducer(existingState, action);

      expect(state.items[0].quantity).toBe(3);
      expect(state.subtotal).toBe(150);
    });
  });

  describe('removeFromCart', () => {
    it('should update cart after removing item', () => {
      const existingState = {
        ...initialState,
        items: [
          { id: 1, productId: 100, quantity: 2, price: 50 },
          { id: 2, productId: 200, quantity: 1, price: 75 },
        ],
        totalItems: 3,
        subtotal: 175,
      };

      const mockCartData = {
        items: [{ id: 2, productId: 200, quantity: 1, price: 75 }],
        totalItems: 1,
        subtotal: 75,
      };

      const action = {
        type: 'cart/removeFromCart/fulfilled',
        payload: mockCartData,
      };

      const state = cartReducer(existingState, action);

      expect(state.items.length).toBe(1);
      expect(state.subtotal).toBe(75);
    });
  });

  describe('clearCart', () => {
    it('should empty cart on fulfilled', () => {
      const existingState = {
        ...initialState,
        items: [{ id: 1, productId: 100, quantity: 2 }],
        totalItems: 2,
        subtotal: 100,
      };

      const mockCartData = {
        items: [],
        totalItems: 0,
        subtotal: 0,
      };

      const action = {
        type: 'cart/clearCart/fulfilled',
        payload: mockCartData,
      };

      const state = cartReducer(existingState, action);

      expect(state.items).toEqual([]);
      expect(state.totalItems).toBe(0);
      expect(state.subtotal).toBe(0);
    });
  });
});
