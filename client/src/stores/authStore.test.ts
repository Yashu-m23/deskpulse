import { beforeEach, describe, expect, it } from 'vitest';

import { useAuthStore } from './authStore';

type StorageRecord = Record<string, string>;

const createStorage = () => {
  let store: StorageRecord = {};
  return {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
};

declare global {
  // eslint-disable-next-line no-var
  var localStorage: ReturnType<typeof createStorage>;
}

beforeEach(() => {
  globalThis.localStorage = createStorage();
  useAuthStore.setState({
    token: null,
    userId: null,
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
      email: 'agent@company.com',
      storedRole: 'SUPPORT_AGENT',
      activeRole: 'SUPPORT_AGENT',
    });

    const state = useAuthStore.getState();
    expect(state.userId).toBe(10);
    expect(state.email).toBe('agent@company.com');
    expect(state.storedRole).toBe('SUPPORT_AGENT');
    expect(state.activeRole).toBe('SUPPORT_AGENT');
  });

  it('clears auth state', () => {
    useAuthStore.setState({
      token: 'token',
      userId: 1,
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
    expect(state.email).toBeNull();
    expect(state.storedRole).toBeNull();
    expect(state.activeRole).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
