import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { updateSlaPolicy } from '../api';
import type { Priority, SlaPolicyUpdate } from '@/api/types';

export const useUpdateSlaPolicyMutation = () => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { priority: Priority; payload: SlaPolicyUpdate }) =>
      updateSlaPolicy(params.priority, params.payload, token as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['slaPolicies'] });
    },
  });
};
