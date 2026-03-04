import { useQuery } from '@tanstack/react-query';

import { suggestKbArticles } from '@/api/kb';
import { useAuthStore } from '@/stores/authStore';

import type { Category } from '../types';

export const useKbSearchQuery = (query: string, category?: Category) => {
  const token = useAuthStore(state => state.token);
  const normalized = query.trim();

  return useQuery({
    queryKey: ['kbSearch', normalized, category ?? 'ALL'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      const response = await suggestKbArticles({ query: normalized, category }, token);
      const items = response.items.filter(article => article.is_published);
      return { ...response, items, total: items.length };
    },
    enabled: Boolean(token) && normalized.length >= 3,
  });
};
