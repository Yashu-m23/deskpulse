import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useAdminKbListQuery } from '@/features/admin-kb/hooks';

const listAdminKbArticlesMock = vi.fn();

vi.mock('@/features/admin-kb/api', () => ({
  listAdminKbArticles: (...args: unknown[]) => listAdminKbArticlesMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useAdminKbListQuery', () => {
  beforeEach(() => {
    listAdminKbArticlesMock.mockResolvedValue({ items: [], total: 0, limit: 10, offset: 0 });
    useAuthStore.setState({ token: 'token' });
  });

  it('calls listAdminKbArticles with filters and pagination', async () => {
    const { result } = renderHook(
      () =>
        useAdminKbListQuery({
          query: 'vpn',
          category: 'NETWORK',
          statusFilter: 'PUBLISHED',
          limit: 20,
          offset: 40,
        }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listAdminKbArticlesMock).toHaveBeenCalledWith(
      {
        query: 'vpn',
        category: 'NETWORK',
        statusFilter: 'PUBLISHED',
        limit: 20,
        offset: 40,
      },
      'token'
    );
  });
});
