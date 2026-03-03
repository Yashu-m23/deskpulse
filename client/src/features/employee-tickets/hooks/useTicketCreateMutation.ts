import { useMutation } from '@tanstack/react-query';

import { createTicket, type TicketCreate } from '@/api/tickets';
import { useAuthStore } from '@/stores/authStore';

export const useTicketCreateMutation = () => {
  const token = useAuthStore(state => state.token);

  return useMutation({
    mutationFn: async (payload: TicketCreate) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return createTicket(payload, token);
    },
  });
};
