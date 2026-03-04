import { useQuery } from '@tanstack/react-query';

import { getAsset } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useAssetDetailQuery = (assetId?: number) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['assetDetail', assetId],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      if (!assetId) {
        throw new Error('Missing asset id');
      }
      return getAsset(assetId, token);
    },
    enabled: Boolean(token && assetId),
  });
};
