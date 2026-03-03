import { useQuery } from '@tanstack/react-query';

import { listTicketMessages } from '@/api/tickets';
import { useAuthStore } from '@/stores/authStore';

export const useTicketMessagesQuery = (ticketId?: number) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['ticketMessages', ticketId],
    queryFn: async () => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return listTicketMessages(ticketId, token);
    },
    enabled: Boolean(token) && Boolean(ticketId),
  });
};
