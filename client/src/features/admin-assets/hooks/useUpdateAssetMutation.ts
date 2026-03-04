import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateAsset } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useUpdateAssetMutation = (assetId?: number) => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Parameters<typeof updateAsset>[1]) => {
      if (!token) {
        throw new Error('Missing token');
      }
      if (!assetId) {
        throw new Error('Missing asset id');
      }
      return updateAsset(assetId, payload, token);
    },
    onSuccess: () => {
      if (assetId) {
        queryClient.invalidateQueries({ queryKey: ['assetDetail', assetId] });
      }
      queryClient.invalidateQueries({ queryKey: ['adminAssets'] });
    },
  });
};
