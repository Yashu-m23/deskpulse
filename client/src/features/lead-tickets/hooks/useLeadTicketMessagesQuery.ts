import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { listTicketMessages } from '../api';

export const useLeadTicketMessagesQuery = (ticketId?: number | null) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['leadTicketMessages', ticketId],
    queryFn: async () => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return listTicketMessages(ticketId, token);
    },
    enabled: Boolean(token && ticketId),
  });
};
