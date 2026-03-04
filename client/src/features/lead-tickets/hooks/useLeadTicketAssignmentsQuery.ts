import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { listTicketAssignments } from '@/api/tickets';

export const useLeadTicketAssignmentsQuery = (ticketId: number | null) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['leadTicketAssignments', ticketId],
    queryFn: async () => {
      if (!token || !ticketId) {
        throw new Error('Missing token or ticket id');
      }
      return listTicketAssignments(ticketId, token);
    },
    enabled: Boolean(token && ticketId),
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
