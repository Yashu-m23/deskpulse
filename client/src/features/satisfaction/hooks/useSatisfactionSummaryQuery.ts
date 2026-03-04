import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { getSatisfactionSummary } from '../api';

export const useSatisfactionSummaryQuery = () => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['satisfactionSummary'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return getSatisfactionSummary(token);
    },
    enabled: Boolean(token),
  });
};
