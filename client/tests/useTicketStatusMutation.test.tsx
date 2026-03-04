import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { useAuthStore } from '@/stores/authStore';

import { useTicketStatusMutation } from '@/features/agent-tickets/hooks/useTicketStatusMutation';

const updateTicketStatusMock = vi.fn();
vi.mock('@/features/agent-tickets/api', () => ({
  updateTicketStatus: (...args: unknown[]) => updateTicketStatusMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useTicketStatusMutation', () => {
  beforeEach(() => {
    updateTicketStatusMock.mockResolvedValue({ id: 1 });
    useAuthStore.setState({ token: 'token' });
  });

  it('posts status updates', async () => {
    const { result } = renderHook(() => useTicketStatusMutation(1), { wrapper });

    await result.current.mutateAsync({ status: 'IN_PROGRESS' });

    expect(updateTicketStatusMock).toHaveBeenCalledWith(1, { status: 'IN_PROGRESS' }, 'token');
  });
});
