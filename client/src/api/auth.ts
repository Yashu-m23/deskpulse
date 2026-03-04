import { getJson, postJson } from './http';

export type Role = 'EMPLOYEE' | 'SUPPORT_AGENT' | 'TEAM_LEAD' | 'IT_ADMIN';

export interface LoginRequest {
  email: string;
  password: string;
  active_role: Role;
}

export interface LoginResponse {
  access_token: string;
  token_type: 'bearer';
  active_role: Role;
  user_id: number;
  employee_id: string;
}

export interface AuthMeResponse {
  user_id: number;
  employee_id: string;
  email: string;
  stored_role: Role;
  active_role: Role;
  allowed_roles: Role[];
  first_name: string;
  last_name: string;
}

export interface SwitchRoleRequest {
  active_role: Role;
}

export interface SwitchRoleResponse {
  access_token: string;
  token_type: 'bearer';
  active_role: Role;
}

export const login = (payload: LoginRequest) =>
  postJson<LoginResponse, LoginRequest>('/auth/login', payload);

export const fetchMe = (token: string) => getJson<AuthMeResponse>('/auth/me', token);

export const switchRole = (payload: SwitchRoleRequest, token: string) =>
  postJson<SwitchRoleResponse, SwitchRoleRequest>('/auth/switch-role', payload, token);
