import { useQuery } from '@tanstack/react-query';

import { getAdminKbArticle } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useAdminKbArticleQuery = (articleId: number | null) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['adminKbArticle', articleId],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      if (!articleId) {
        throw new Error('Missing article id');
      }
      return getAdminKbArticle(articleId, token);
    },
    enabled: Boolean(token && articleId),
  });
};
