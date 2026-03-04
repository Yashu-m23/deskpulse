import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { listTeamTickets } from '../api';

export const useLeadTicketsQuery = () => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['leadTickets'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listTeamTickets({}, token);
    },
    enabled: Boolean(token),
  });
};
