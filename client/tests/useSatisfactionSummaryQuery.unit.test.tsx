import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useSatisfactionSummaryQuery } from '@/features/satisfaction/hooks';

const getSatisfactionSummaryMock = vi.fn();

vi.mock('@/features/satisfaction/api', () => ({
  getSatisfactionSummary: (...args: unknown[]) => getSatisfactionSummaryMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useSatisfactionSummaryQuery', () => {
  beforeEach(() => {
    getSatisfactionSummaryMock.mockResolvedValue({ items: [], total: 0 });
    useAuthStore.setState({ token: 'token' });
  });

  it('calls getSatisfactionSummary with token', async () => {
    const { result } = renderHook(() => useSatisfactionSummaryQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getSatisfactionSummaryMock).toHaveBeenCalledWith('token');
  });
});
