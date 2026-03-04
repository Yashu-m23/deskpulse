import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { useAdminAssetsQuery } from '@/features/admin-assets/hooks';

const listAssetsMock = vi.fn();

vi.mock('@/features/admin-assets/api', () => ({
  listAssets: (...args: unknown[]) => listAssetsMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useAdminAssetsQuery', () => {
  beforeEach(() => {
    listAssetsMock.mockResolvedValue({ items: [], total: 0 });
    useAuthStore.setState({ token: 'token' });
  });

  it('calls listAssets with filters and pagination', async () => {
    const { result } = renderHook(
      () =>
        useAdminAssetsQuery({
          status: 'AVAILABLE',
          type: 'LAPTOP',
          search: 'Dell',
          assignedTo: 10,
          limit: 20,
          offset: 40,
        }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listAssetsMock).toHaveBeenCalledWith(
      {
        status: 'AVAILABLE',
        type: 'LAPTOP',
        search: 'Dell',
        assigned_to: 10,
        limit: 20,
        offset: 40,
      },
      'token'
    );
  });
});
