import { getJson } from './http';
import type { DashboardSummary } from '@/features/admin-dashboard/types';

export interface AdminDashboardQuery {
  timeWindow: '7d' | '30d';
}

export const getAdminDashboardSummary = (params: AdminDashboardQuery, token: string) =>
  getJson<DashboardSummary>(`/admin/dashboard/summary?time_window=${params.timeWindow}`, token);
