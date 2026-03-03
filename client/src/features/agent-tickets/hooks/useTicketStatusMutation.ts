import { useMutation } from '@tanstack/react-query';

import type { TicketStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

import { updateTicketStatus } from '../api';

export const useTicketStatusMutation = (ticketId?: number) => {
  const token = useAuthStore(state => state.token);

  return useMutation({
    mutationFn: async (payload: { status: TicketStatus }) => {
      if (!token || !ticketId) {
        throw new Error('Missing token');
      }
      return updateTicketStatus(ticketId, payload, token);
    },
  });
};
