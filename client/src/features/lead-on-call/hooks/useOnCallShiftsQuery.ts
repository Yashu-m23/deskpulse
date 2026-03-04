import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { listOnCallShifts } from '../api';

export const useOnCallShiftsQuery = () => {
  const token = useAuthStore(state => state.token);

  return useQuery({
    queryKey: ['onCallShifts'],
    queryFn: async () => {
      if (!token) {
        throw new Error('Missing token');
      }
      return listOnCallShifts(token);
    },
    enabled: Boolean(token),
  });
};
