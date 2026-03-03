import { beforeEach, describe, expect, it } from 'vitest';

import { useAuthStore } from './authStore';

const createStorage = (): Storage => {
  let store: Record<string, string> = {};

  return {
    get length() {
      return Object.keys(store).length;
    },
    clear: () => {
      store = {};
    },
    getItem: (key: string) =>
      Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null,
    key: (index: number) => Object.keys(store)[index] ?? null,
    removeItem: (key: string) => {
      delete store[key];
    },
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
  };
};

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createStorage(),
    configurable: true,
  });
  useAuthStore.setState({
    token: null,
    userId: null,
    employeeId: null,
    email: null,
    storedRole: null,
    activeRole: null,
    isAuthenticated: false,
  });
});

describe('authStore', () => {
  it('sets token and authentication flag', () => {
    const { setToken } = useAuthStore.getState();
    setToken('token-123');

    const state = useAuthStore.getState();
    expect(state.token).toBe('token-123');
    expect(state.isAuthenticated).toBe(true);
  });

  it('sets user profile fields', () => {
    const { setUser } = useAuthStore.getState();
    setUser({
      userId: 10,
      employeeId: 'EMP-0010',
      email: 'agent@company.com',
      storedRole: 'SUPPORT_AGENT',
      activeRole: 'SUPPORT_AGENT',
    });

    const state = useAuthStore.getState();
    expect(state.userId).toBe(10);
    expect(state.employeeId).toBe('EMP-0010');
    expect(state.email).toBe('agent@company.com');
    expect(state.storedRole).toBe('SUPPORT_AGENT');
    expect(state.activeRole).toBe('SUPPORT_AGENT');
  });

  it('clears auth state', () => {
    useAuthStore.setState({
      token: 'token',
      userId: 1,
      employeeId: 'EMP-0001',
      email: 'user@company.com',
      storedRole: 'EMPLOYEE',
      activeRole: 'EMPLOYEE',
      isAuthenticated: true,
    });

    const { clearAuth } = useAuthStore.getState();
    clearAuth();

    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.userId).toBeNull();
    expect(state.employeeId).toBeNull();
    expect(state.email).toBeNull();
    expect(state.storedRole).toBeNull();
    expect(state.activeRole).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
