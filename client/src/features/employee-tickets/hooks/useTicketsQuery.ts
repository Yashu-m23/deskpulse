import { useQuery } from '@tanstack/react-query';

import { listTickets } from '@/api/tickets';
import type { Category, Priority, TicketStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

export const useTicketsQuery = (params: {
  requesterId?: number | null;
  status?: TicketStatus;
  priority?: Priority;
  category?: Category;
  limit?: number;
  offset?: number;
}) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: [
      'employeeTickets',
      params.requesterId,
      params.status,
      params.priority,
      params.category,
      params.limit,
      params.offset,
    ],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listTickets(
        {
          requester_id: params.requesterId ?? undefined,
          status: params.status,
          priority: params.priority,
          category: params.category,
          limit: params.limit,
          offset: params.offset,
        },
        token
      );
    },
    enabled: Boolean(token) && Boolean(params.requesterId),
  });
};
