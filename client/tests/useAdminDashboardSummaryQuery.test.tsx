import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useAdminDashboardSummaryQuery } from '@/features/admin-dashboard/hooks';

const getSummaryMock = vi.fn();

vi.mock('@/features/admin-dashboard/api', () => ({
  getAdminDashboardSummary: (...args: unknown[]) => getSummaryMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useAdminDashboardSummaryQuery', () => {
  beforeEach(() => {
    getSummaryMock.mockResolvedValue({});
  });

  it('does not run without a token', async () => {
    useAuthStore.setState({ token: null });

    const { result } = renderHook(() => useAdminDashboardSummaryQuery('7d'), { wrapper });

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(getSummaryMock).not.toHaveBeenCalled();
  });

  it('fetches summary when token exists', async () => {
    useAuthStore.setState({ token: 'token' });

    const { result } = renderHook(() => useAdminDashboardSummaryQuery('30d'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getSummaryMock).toHaveBeenCalledWith({ timeWindow: '30d' }, 'token');
  });
});
