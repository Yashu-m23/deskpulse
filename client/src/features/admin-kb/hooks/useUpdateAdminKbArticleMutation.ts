import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateAdminKbArticle } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useUpdateAdminKbArticleMutation = (articleId: number) => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Parameters<typeof updateAdminKbArticle>[1]) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return updateAdminKbArticle(articleId, payload, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminKbList'] });
      queryClient.invalidateQueries({ queryKey: ['adminKbArticle', articleId] });
    },
  });
};
