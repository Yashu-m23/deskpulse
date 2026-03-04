import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Role } from '@/api/auth';

interface AuthState {
  token: string | null;
  userId: number | null;
  employeeId: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  allowedRoles: Role[];
  storedRole: Role | null;
  activeRole: Role | null;
  isAuthenticated: boolean;
  setToken: (token: string | null) => void;
  setSession: (payload: { token: string | null; activeRole: Role | null }) => void;
  setUser: (payload: {
    userId: number;
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    allowedRoles: Role[];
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
      firstName: null,
      lastName: null,
      allowedRoles: [],
      storedRole: null,
      activeRole: null,
      isAuthenticated: false,
      setToken: token => set({ token, isAuthenticated: Boolean(token) }),
      setSession: payload =>
        set({
          token: payload.token,
          activeRole: payload.activeRole,
          isAuthenticated: Boolean(payload.token),
        }),
      setUser: payload =>
        set({
          userId: payload.userId,
          employeeId: payload.employeeId,
          email: payload.email,
          firstName: payload.firstName,
          lastName: payload.lastName,
          allowedRoles: payload.allowedRoles,
          storedRole: payload.storedRole,
          activeRole: payload.activeRole,
        }),
      clearAuth: () =>
        set({
          token: null,
          userId: null,
          employeeId: null,
          email: null,
          firstName: null,
          lastName: null,
          allowedRoles: [],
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
