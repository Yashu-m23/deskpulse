import { useMutation } from '@tanstack/react-query';

import { switchRole } from '@/api/auth';
import { useAuthStore } from '@/stores/authStore';

export const useRoleSwitchMutation = () => {
  const token = useAuthStore(state => state.token);

  return useMutation({
    mutationFn: async (activeRole: Parameters<typeof switchRole>[0]['active_role']) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return switchRole({ active_role: activeRole }, token);
    },
  });
};
