import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import { useSlaPoliciesQuery } from '@/features/admin-sla-policies/hooks';

const listSlaPoliciesMock = vi.fn();

vi.mock('@/features/admin-sla-policies/api', () => ({
  listSlaPolicies: (...args: unknown[]) => listSlaPoliciesMock(...args),
  updateSlaPolicy: vi.fn(),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useSlaPoliciesQuery', () => {
  beforeEach(() => {
    listSlaPoliciesMock.mockResolvedValue([]);
  });

  it('does not run without a token', async () => {
    useAuthStore.setState({ token: null });

    const { result } = renderHook(() => useSlaPoliciesQuery(), { wrapper });

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(listSlaPoliciesMock).not.toHaveBeenCalled();
  });

  it('fetches policies when token exists', async () => {
    useAuthStore.setState({ token: 'token' });

    const { result } = renderHook(() => useSlaPoliciesQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listSlaPoliciesMock).toHaveBeenCalledWith('token');
  });
});
