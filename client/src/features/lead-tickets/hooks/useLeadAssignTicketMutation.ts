import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { assignTicket } from '../api';

export const useLeadAssignTicketMutation = (ticketId?: number | null) => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (assignedAgentId: number) => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return assignTicket(ticketId, { assigned_agent_id: assignedAgentId }, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leadTickets'] });
      if (ticketId) {
        queryClient.invalidateQueries({ queryKey: ['leadTicket', ticketId] });
      }
    },
  });
};
