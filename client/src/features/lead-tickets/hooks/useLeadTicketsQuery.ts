import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import type { Category, Priority, TicketStatus } from '@/api/types';

import { listTeamTickets } from '../api';

export const useLeadTicketsQuery = (params: {
  status?: TicketStatus | null;
  priority?: Priority | null;
  category?: Category | null;
  limit?: number;
  offset?: number;
}) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: [
      'leadTickets',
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
      return listTeamTickets(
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
