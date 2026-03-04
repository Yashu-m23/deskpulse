import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useTicketSatisfactionQuery } from '@/features/satisfaction/hooks';

const getTicketSatisfactionMock = vi.fn();

vi.mock('@/features/satisfaction/api', () => ({
  getTicketSatisfaction: (...args: unknown[]) => getTicketSatisfactionMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useTicketSatisfactionQuery', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: 'token' });
    getTicketSatisfactionMock.mockResolvedValue({ ticket_id: 1, rating: 5 });
  });

  it('calls getTicketSatisfaction with token', async () => {
    const { result } = renderHook(() => useTicketSatisfactionQuery(1), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getTicketSatisfactionMock).toHaveBeenCalledWith(1, 'token');
  });
});
