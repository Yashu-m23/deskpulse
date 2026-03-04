import type { Role } from '@/api/auth';

export interface RoleOption {
  id: Role;
  label: string;
  value: Role;
}

export interface ProfileSummary {
  name: string;
  email: string;
  employeeId: string;
  activeRole: Role;
  allowedRoles: Role[];
}
