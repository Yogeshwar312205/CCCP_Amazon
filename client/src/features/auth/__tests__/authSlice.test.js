import { describe, it, expect, beforeEach } from 'vitest';
import authReducer, { logout, clearError } from '../authSlice';

describe('authSlice', () => {
  let initialState;

  beforeEach(() => {
    initialState = {
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
      error: null,
    };
    localStorage.clear();
  });

  describe('reducers', () => {
    it('should handle logout', () => {
      const stateWithUser = {
        user: { id: 1, email: 'test@example.com' },
        token: 'test-token',
        isAuthenticated: true,
        loading: false,
        error: null,
      };

      const nextState = authReducer(stateWithUser, logout());

      expect(nextState.user).toBeNull();
      expect(nextState.token).toBeNull();
      expect(nextState.isAuthenticated).toBe(false);
      expect(nextState.error).toBeNull();
    });

    it('should handle clearError', () => {
      const stateWithError = {
        ...initialState,
        error: 'Some error message',
      };

      const nextState = authReducer(stateWithError, clearError());

      expect(nextState.error).toBeNull();
    });
  });

  describe('initial state', () => {
    it('should return initial state when no action is provided', () => {
      const state = authReducer(undefined, { type: 'unknown' });

      expect(state).toHaveProperty('user');
      expect(state).toHaveProperty('token');
      expect(state).toHaveProperty('isAuthenticated');
      expect(state).toHaveProperty('loading');
      expect(state).toHaveProperty('error');
    });
  });

  describe('registerUser async thunk', () => {
    it('should set loading to true on pending', () => {
      const action = { type: 'auth/register/pending' };
      const state = authReducer(initialState, action);

      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('should set user and token on fulfilled', () => {
      const mockUser = { id: 1, email: 'newuser@example.com' };
      const mockToken = 'new-auth-token';

      const action = {
        type: 'auth/register/fulfilled',
        payload: {
          data: {
            user: mockUser,
            token: mockToken,
          },
        },
      };

      const state = authReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.token).toBe(mockToken);
    });

    it('should set error on rejected', () => {
      const errorMessage = 'Registration failed';
      const action = {
        type: 'auth/register/rejected',
        payload: errorMessage,
      };

      const state = authReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });
  });

  describe('loginUser async thunk', () => {
    it('should set loading to true on pending', () => {
      const action = { type: 'auth/login/pending' };
      const state = authReducer(initialState, action);

      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('should set user and token on fulfilled', () => {
      const mockUser = { id: 2, email: 'login@example.com' };
      const mockToken = 'login-token';

      const action = {
        type: 'auth/login/fulfilled',
        payload: {
          data: {
            user: mockUser,
            token: mockToken,
          },
        },
      };

      const state = authReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.token).toBe(mockToken);
    });

    it('should set error on rejected', () => {
      const errorMessage = 'Invalid credentials';
      const action = {
        type: 'auth/login/rejected',
        payload: errorMessage,
      };

      const state = authReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });
  });

  describe('fetchCurrentUser async thunk', () => {
    it('should update user on fulfilled', () => {
      const mockUser = { id: 3, email: 'current@example.com' };

      const action = {
        type: 'auth/fetchMe/fulfilled',
        payload: mockUser,
      };

      const state = authReducer(initialState, action);

      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
    });

    it('should clear auth state on rejected', () => {
      const stateWithAuth = {
        user: { id: 1 },
        token: 'old-token',
        isAuthenticated: true,
        loading: false,
        error: null,
      };

      const action = { type: 'auth/fetchMe/rejected' };

      const state = authReducer(stateWithAuth, action);

      expect(state.user).toBeNull();
      expect(state.token).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });
  });
});
