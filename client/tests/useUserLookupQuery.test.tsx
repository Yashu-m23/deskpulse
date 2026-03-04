import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useUserLookupQuery } from '@/features/admin-assets/hooks';

const searchUsersMock = vi.fn();

vi.mock('@/features/admin-assets/api', () => ({
  searchUsers: (...args: unknown[]) => searchUsersMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useUserLookupQuery', () => {
  beforeEach(() => {
    searchUsersMock.mockResolvedValue([]);
    useAuthStore.setState({ token: 'token' });
  });

  it('fetches only when query length is at least 2', async () => {
    const { result, rerender } = renderHook(
      ({ query }) => useUserLookupQuery(query),
      { wrapper, initialProps: { query: 'a' } }
    );

    expect(result.current.isFetching).toBe(false);
    rerender({ query: 'ab' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(searchUsersMock).toHaveBeenCalledWith({ q: 'ab', active_only: true }, 'token');
  });
});
