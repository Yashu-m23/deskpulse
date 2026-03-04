import { useMutation } from '@tanstack/react-query';

import { submitSatisfaction } from '../api';
import { useAuthStore } from '@/stores/authStore';

export const useSubmitSatisfactionMutation = (ticketId: number) => {
  const token = useAuthStore(state => state.token);

  return useMutation({
    mutationFn: async (payload: { rating: number; comment?: string | null }) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return submitSatisfaction(ticketId, payload, token);
    },
  });
};
