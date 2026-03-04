import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { createOnCallShift, updateOnCallShift } from '../api';
import type { OnCallShiftCreate, OnCallShiftUpdate } from '../types';

export const useCreateOnCallShiftMutation = () => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: OnCallShiftCreate) => {
      if (!token) {
        throw new Error('Missing token');
      }
      return createOnCallShift(payload, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onCallShifts'] });
    },
  });
};

export const useUpdateOnCallShiftMutation = (shiftId?: number | null) => {
  const token = useAuthStore(state => state.token);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: OnCallShiftUpdate) => {
      if (!token || !shiftId) {
        throw new Error('Missing token or shift id');
      }
      return updateOnCallShift(shiftId, payload, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onCallShifts'] });
    },
  });
};
