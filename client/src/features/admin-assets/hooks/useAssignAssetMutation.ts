import { useMutation, useQueryClient } from '@tanstack/react-query';

import { assignAsset } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useAssignAssetMutation = (assetId?: number) => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Parameters<typeof assignAsset>[1]) => {
      if (!token) {
        throw new Error('Missing token');
      }
      if (!assetId) {
        throw new Error('Missing asset id');
      }
      return assignAsset(assetId, payload, token);
    },
    onSuccess: () => {
      if (assetId) {
        queryClient.invalidateQueries({ queryKey: ['assetDetail', assetId] });
        queryClient.invalidateQueries({ queryKey: ['assetAssignments', assetId] });
      }
      queryClient.invalidateQueries({ queryKey: ['adminAssets'] });
    },
  });
};
