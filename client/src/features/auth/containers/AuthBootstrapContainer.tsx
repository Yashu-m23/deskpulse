import { useEffect } from 'react';

import { useAuthStore } from '@/stores/authStore';

import { AuthBootstrap } from '../components/AuthBootstrap';
import { useAuthMeQuery } from '../hooks/useAuthMeQuery';

export const AuthBootstrapContainer = () => {
  const setUser = useAuthStore(state => state.setUser);
  const clearAuth = useAuthStore(state => state.clearAuth);
  const { data, isError } = useAuthMeQuery();

  useEffect(() => {
    if (data) {
      setUser({
        userId: data.user_id,
        employeeId: data.employee_id,
        email: data.email,
        firstName: data.first_name,
        lastName: data.last_name,
        allowedRoles: data.allowed_roles,
        storedRole: data.stored_role,
        activeRole: data.active_role,
      });
    }
  }, [data, setUser]);

  useEffect(() => {
    if (isError) {
      clearAuth();
    }
  }, [clearAuth, isError]);

  return <AuthBootstrap />;
};
