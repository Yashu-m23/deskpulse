import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';
import {
  useCreateAdminKbArticleMutation,
  useUpdateAdminKbArticleMutation,
} from '@/features/admin-kb/hooks';

const createAdminKbArticleMock = vi.fn();
const updateAdminKbArticleMock = vi.fn();

vi.mock('@/features/admin-kb/api', () => ({
  createAdminKbArticle: (...args: unknown[]) => createAdminKbArticleMock(...args),
  updateAdminKbArticle: (...args: unknown[]) => updateAdminKbArticleMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useAdminKb mutations', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: 'token' });
    createAdminKbArticleMock.mockResolvedValue({ id: 1 });
    updateAdminKbArticleMock.mockResolvedValue({ id: 1 });
  });

  it('create mutation sends only form payload', async () => {
    const { result } = renderHook(() => useCreateAdminKbArticleMutation(), { wrapper });

    await act(async () => {
      result.current.mutate({
        title: 'Reset VPN',
        content: 'Steps',
        category: 'NETWORK',
        search_keywords: 'vpn reset',
        is_published: true,
      });
    });

    expect(createAdminKbArticleMock).toHaveBeenCalledWith(
      {
        title: 'Reset VPN',
        content: 'Steps',
        category: 'NETWORK',
        search_keywords: 'vpn reset',
        is_published: true,
      },
      'token'
    );
  });

  it('update mutation sends patch payload', async () => {
    const { result } = renderHook(() => useUpdateAdminKbArticleMutation(42), { wrapper });

    await act(async () => {
      result.current.mutate({ title: 'Updated', is_published: false });
    });

    expect(updateAdminKbArticleMock).toHaveBeenCalledWith(
      42,
      { title: 'Updated', is_published: false },
      'token'
    );
  });
});
