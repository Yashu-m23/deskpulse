import type { Role } from '@/api/auth';

export const getRoleLabel = (role: Role) => {
  switch (role) {
    case 'EMPLOYEE':
      return 'Employee';
    case 'SUPPORT_AGENT':
      return 'Support Agent';
    case 'TEAM_LEAD':
      return 'Team Lead';
    case 'IT_ADMIN':
      return 'IT Admin';
    default:
      return role;
  }
};

export const getHomePathForRole = (role: Role) => {
  switch (role) {
    case 'EMPLOYEE':
      return '/employee/tickets';
    case 'SUPPORT_AGENT':
      return '/agent/tickets';
    case 'TEAM_LEAD':
      return '/lead/tickets';
    case 'IT_ADMIN':
      return '/admin/dashboard';
    default:
      return '/';
  }
};
