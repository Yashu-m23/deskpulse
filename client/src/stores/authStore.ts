import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Role } from '@/api/auth';

interface AuthState {
  token: string | null;
  userId: number | null;
  employeeId: string | null;
  email: string | null;
  storedRole: Role | null;
  activeRole: Role | null;
  isAuthenticated: boolean;
  setToken: (token: string | null) => void;
  setUser: (payload: {
    userId: number;
    employeeId: string;
    email: string;
    storedRole: Role;
    activeRole: Role;
  }) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      token: null,
      userId: null,
      employeeId: null,
      email: null,
      storedRole: null,
      activeRole: null,
      isAuthenticated: false,
      setToken: token => set({ token, isAuthenticated: Boolean(token) }),
      setUser: payload =>
        set({
          userId: payload.userId,
          employeeId: payload.employeeId,
          email: payload.email,
          storedRole: payload.storedRole,
          activeRole: payload.activeRole,
        }),
      clearAuth: () =>
        set({
          token: null,
          userId: null,
          employeeId: null,
          email: null,
          storedRole: null,
          activeRole: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'deskpulse-auth',
      partialize: state => ({ token: state.token }),
    }
  )
);
