import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { listTeamAgents } from '../api';

export const useLeadAgentsQuery = (enabled: boolean) => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['leadAgents'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listTeamAgents(token);
    },
    enabled: Boolean(token && enabled),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
