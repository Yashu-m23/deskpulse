import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useSubmitSatisfactionMutation } from '@/features/satisfaction/hooks';

const submitSatisfactionMock = vi.fn();

vi.mock('@/features/satisfaction/api', () => ({
  submitSatisfaction: (...args: unknown[]) => submitSatisfactionMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useSubmitSatisfactionMutation', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: 'token' });
    submitSatisfactionMock.mockResolvedValue({ ticket_id: 1 });
  });

  it('submits rating and comment', async () => {
    const { result } = renderHook(() => useSubmitSatisfactionMutation(1), { wrapper });

    await act(async () => {
      result.current.mutate({ rating: 5, comment: 'Great' });
    });

    expect(submitSatisfactionMock).toHaveBeenCalledWith(
      1,
      { rating: 5, comment: 'Great' },
      'token'
    );
  });
});
