import { useQuery } from '@tanstack/react-query';

import { listAssets } from '../api';
import type { AssetStatus, AssetType } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

export const useAdminAssetsQuery = (params: {
  status: AssetStatus | null;
  type: AssetType | null;
  search: string;
  assignedTo: number | null;
  limit: number;
  offset: number;
}) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['adminAssets', params],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listAssets(
        {
          status: params.status,
          type: params.type,
          search: params.search || null,
          assigned_to: params.assignedTo,
          limit: params.limit,
          offset: params.offset,
        },
        token
      );
    },
    enabled: Boolean(token),
  });
};
