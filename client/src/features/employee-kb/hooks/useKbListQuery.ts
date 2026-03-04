import { useQuery } from '@tanstack/react-query';

import { listKbArticles } from '@/api/kb';
import { useAuthStore } from '@/stores/authStore';

import type { Category } from '../types';

export const useKbListQuery = (category?: Category) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['kbList', category ?? 'ALL'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listKbArticles({ category, is_published: true }, token);
    },
    enabled: Boolean(token),
  });
};
