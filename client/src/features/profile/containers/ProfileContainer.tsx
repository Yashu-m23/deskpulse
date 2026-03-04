import { useMemo } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { getHomePathForRole, getRoleLabel } from '@/utils/roles';

import { ProfileView } from '../components/ProfileView';
import { useRoleSwitchMutation } from '../hooks/useRoleSwitchMutation';
import type { RoleOption } from '../types';

const formatError = (error: unknown) => {
  if (!error) {
    return null;
  }
  if (error instanceof ApiError) {
    return `${error.status} ${error.message}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
};

export const ProfileContainer = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const token = useAuthStore(state => state.token);
  const activeRole = useAuthStore(state => state.activeRole);
  const storedRole = useAuthStore(state => state.storedRole);
  const email = useAuthStore(state => state.email);
  const employeeId = useAuthStore(state => state.employeeId);
  const firstName = useAuthStore(state => state.firstName);
  const lastName = useAuthStore(state => state.lastName);
  const allowedRoles = useAuthStore(state => state.allowedRoles);
  const setSession = useAuthStore(state => state.setSession);
  const clearAuth = useAuthStore(state => state.clearAuth);

  const roleSwitchMutation = useRoleSwitchMutation();

  const roleOptions = useMemo<RoleOption[]>(
    () =>
      allowedRoles.map(role => ({
        id: role,
        label: getRoleLabel(role),
        value: role,
      })),
    [allowedRoles]
  );

  const selectedRole = useMemo(
    () => roleOptions.find(option => option.value === activeRole) ?? null,
    [roleOptions, activeRole]
  );

  if (!token) {
    return <Navigate to="/sign-in" replace />;
  }

  if (!activeRole || !storedRole) {
    return <div className="profile-layout__auth">Loading your profile...</div>;
  }

  const handleRoleChange = (role: RoleOption) => {
    if (role.value === activeRole || roleSwitchMutation.isPending) {
      return;
    }

    roleSwitchMutation.mutate(role.value, {
      onSuccess: data => {
        setSession({ token: data.access_token, activeRole: data.active_role });
        queryClient.clear();
        navigate(getHomePathForRole(data.active_role));
      },
    });
  };

  const handleLogout = () => {
    clearAuth();
    queryClient.clear();
    navigate('/sign-in');
  };

  const displayName = firstName && lastName ? `${firstName} ${lastName}` : 'Not available';

  return (
    <ProfileView
      summary={{
        name: displayName,
        email: email ?? 'Not available',
        employeeId: employeeId ?? 'Not available',
        activeRole,
        allowedRoles,
      }}
      roleOptions={roleOptions}
      selectedRole={selectedRole}
      showRoleSwitch={allowedRoles.length > 1}
      isSwitching={roleSwitchMutation.isPending}
      error={formatError(roleSwitchMutation.error)}
      onRoleChange={handleRoleChange}
      onLogout={handleLogout}
      onBack={() => navigate(getHomePathForRole(activeRole))}
    />
  );
};
