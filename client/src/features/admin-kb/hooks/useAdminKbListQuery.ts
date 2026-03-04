import { useQuery } from '@tanstack/react-query';

import { listAdminKbArticles } from '../api';
import type { AdminKbStatusFilter, Category } from '../types';
import { useAuthStore } from '@/stores/authStore';

export const useAdminKbListQuery = (params: {
  query?: string;
  category?: Category;
  statusFilter: AdminKbStatusFilter;
  limit: number;
  offset: number;
}) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['adminKbList', params],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listAdminKbArticles(
        {
          query: params.query,
          category: params.category,
          statusFilter: params.statusFilter,
          limit: params.limit,
          offset: params.offset,
        },
        token
      );
    },
    enabled: Boolean(token),
  });
};
