import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { getTicketSatisfaction } from '../api';

export const useTicketSatisfactionQuery = (ticketId?: number) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['ticketSatisfaction', ticketId],
    queryFn: async () => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return getTicketSatisfaction(ticketId, token);
    },
    enabled: Boolean(token) && Boolean(ticketId),
  });
};
