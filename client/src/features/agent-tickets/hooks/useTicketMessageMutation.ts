import { useMutation } from '@tanstack/react-query';

import type { TicketMessageCreate } from '@/api/tickets';
import { useAuthStore } from '@/stores/authStore';

import { addAgentTicketMessage } from '../api';

export const useTicketMessageMutation = (ticketId?: number) => {
  const token = useAuthStore(state => state.token);

  return useMutation({
    mutationFn: async (payload: TicketMessageCreate) => {
      if (!token || !ticketId) {
        throw new Error('Missing token');
      }
      return addAgentTicketMessage(ticketId, payload, token);
    },
  });
};
