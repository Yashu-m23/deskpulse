import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAsset } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useCreateAssetMutation = () => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Parameters<typeof createAsset>[0]) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return createAsset(payload, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAssets'] });
    },
  });
};
