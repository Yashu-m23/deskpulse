import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useSatisfactionResponsesQuery } from '@/features/satisfaction/hooks';

const listSatisfactionResponsesMock = vi.fn();

vi.mock('@/features/satisfaction/api', () => ({
  listSatisfactionResponses: (...args: unknown[]) => listSatisfactionResponsesMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useSatisfactionResponsesQuery', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: 'token' });
    listSatisfactionResponsesMock.mockResolvedValue({ items: [], total: 0 });
  });

  it('calls listSatisfactionResponses with token and pagination', async () => {
    const { result } = renderHook(() => useSatisfactionResponsesQuery(10, 20), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listSatisfactionResponsesMock).toHaveBeenCalledWith({ limit: 10, offset: 20 }, 'token');
  });
});
