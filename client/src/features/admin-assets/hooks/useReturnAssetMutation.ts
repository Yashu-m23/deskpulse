import { useMutation, useQueryClient } from '@tanstack/react-query';

import { returnAsset } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useReturnAssetMutation = (assetId?: number) => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      if (!assetId) {
        throw new Error('Missing asset id');
      }
      return returnAsset(assetId, token);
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
