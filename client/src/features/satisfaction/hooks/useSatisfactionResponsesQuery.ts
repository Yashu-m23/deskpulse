import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { listSatisfactionResponses } from '../api';

export const useSatisfactionResponsesQuery = (limit = 50, offset = 0) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['satisfactionResponses', limit, offset],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listSatisfactionResponses({ limit, offset }, token);
    },
    enabled: Boolean(token),
  });
};
