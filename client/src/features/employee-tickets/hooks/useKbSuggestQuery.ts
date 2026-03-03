import { useQuery } from '@tanstack/react-query';

import { suggestKbArticles } from '@/api/kb';
import type { Category } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

export const useKbSuggestQuery = (query: string, category?: Category) => {
  const token = useAuthStore(state => state.token);
  const isEnabled = Boolean(token) && query.trim().length >= 3;

  return useQuery({
    queryKey: ['kbSuggest', query.trim(), category ?? 'ALL'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return suggestKbArticles({ query: query.trim(), category }, token);
    },
    enabled: isEnabled,
  });
};
