import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { getAdminDashboardSummary } from '../api';
import type { DashboardTimeWindow, DashboardSummary } from '../types';

export const useAdminDashboardSummaryQuery = (timeWindow: DashboardTimeWindow) => {
  const token = useAuthStore(state => state.token);

  return useQuery<DashboardSummary>({
    queryKey: ['adminDashboardSummary', timeWindow],
    queryFn: async () => getAdminDashboardSummary({ timeWindow }, token as string),
    enabled: Boolean(token),
    placeholderData: keepPreviousData,
  });
};
