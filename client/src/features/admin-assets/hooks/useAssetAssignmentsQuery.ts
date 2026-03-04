import { useQuery } from '@tanstack/react-query';

import { listAssetAssignments } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useAssetAssignmentsQuery = (assetId?: number) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['assetAssignments', assetId],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      if (!assetId) {
        throw new Error('Missing asset id');
      }
      return listAssetAssignments(assetId, token);
    },
    enabled: Boolean(token && assetId),
  });
};
