import { useQuery } from '@tanstack/react-query';

import { getTicket } from '@/api/tickets';
import { useAuthStore } from '@/stores/authStore';

export const useSatisfactionTicketQuery = (ticketId?: number) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: async () => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return getTicket(ticketId, token);
    },
    enabled: Boolean(token) && Boolean(ticketId),
  });
};
