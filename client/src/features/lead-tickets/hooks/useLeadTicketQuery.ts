import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { getTicket } from '../api';

export const useLeadTicketQuery = (ticketId?: number | null) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['leadTicket', ticketId],
    queryFn: async () => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return getTicket(ticketId, token);
    },
    enabled: Boolean(token && ticketId),
  });
};
