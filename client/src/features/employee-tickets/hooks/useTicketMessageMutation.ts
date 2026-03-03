import { useMutation } from '@tanstack/react-query';

import { addTicketMessage, type TicketMessageCreate } from '@/api/tickets';
import { useAuthStore } from '@/stores/authStore';

export const useTicketMessageMutation = (ticketId?: number) => {
  const token = useAuthStore(state => state.token);

  return useMutation({
    mutationFn: async (payload: TicketMessageCreate) => {
      if (!token || !ticketId) {
        throw new Error('Missing token');
      }
      return addTicketMessage(ticketId, payload, token);
    },
  });
};
