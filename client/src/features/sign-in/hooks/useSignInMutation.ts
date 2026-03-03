import { useMutation } from '@tanstack/react-query';

import { login, type LoginRequest } from '@/api/auth';

export const useSignInMutation = () =>
  useMutation({
    mutationFn: (payload: LoginRequest) => login(payload),
  });
