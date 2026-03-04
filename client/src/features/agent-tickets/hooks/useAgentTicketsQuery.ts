import { useQuery } from '@tanstack/react-query';

import type { Category, Priority, TicketStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

import { listAgentTickets } from '../api';

export const useAgentTicketsQuery = (params: {
  status?: TicketStatus | null;
  priority?: Priority | null;
  category?: Category | null;
  limit?: number;
  offset?: number;
}) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: [
      'agentTickets',
      params.status ?? null,
      params.priority ?? null,
      params.category ?? null,
      params.limit,
      params.offset,
    ],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listAgentTickets(
        {
          status: params.status ?? undefined,
          priority: params.priority ?? undefined,
          category: params.category ?? undefined,
          limit: params.limit,
          offset: params.offset,
        },
        token
      );
    },
    enabled: Boolean(token),
  });
};
