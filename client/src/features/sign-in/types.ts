import type { Role } from '@/api/auth';

export interface SignInFormValues {
  email: string;
  password: string;
  activeRole: Role;
}

export interface RoleOption {
  id: Role;
  label: string;
  value: Role;
}
