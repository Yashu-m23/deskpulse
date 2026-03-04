import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminKbArticle } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useCreateAdminKbArticleMutation = () => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Parameters<typeof createAdminKbArticle>[0]) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return createAdminKbArticle(payload, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminKbList'] });
    },
  });
};
