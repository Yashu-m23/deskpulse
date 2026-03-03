import { useQuery } from '@tanstack/react-query';

import { fetchMe } from '@/api/auth';
import { useAuthStore } from '@/stores/authStore';

export const useAuthMeQuery = () => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['auth', 'me', token],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return fetchMe(token);
    },
    enabled: Boolean(token),
  });
};
