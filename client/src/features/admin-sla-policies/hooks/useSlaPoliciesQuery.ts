import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { listSlaPolicies } from '../api';

export const useSlaPoliciesQuery = () => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['slaPolicies'],
    queryFn: async () => listSlaPolicies(token as string),
    enabled: Boolean(token),
  });
};
