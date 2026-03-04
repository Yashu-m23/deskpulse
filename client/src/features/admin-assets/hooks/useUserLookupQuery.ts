import { useQuery } from '@tanstack/react-query';

import { searchUsers } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useUserLookupQuery = (query: string, activeOnly = true) => {
  const token = useAuthStore(state => state.token);
  const trimmed = query.trim();

  return useQuery({
    queryKey: ['userLookup', trimmed, activeOnly],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return searchUsers({ q: trimmed, active_only: activeOnly }, token);
    },
    enabled: Boolean(token && trimmed.length >= 2),
  });
};
