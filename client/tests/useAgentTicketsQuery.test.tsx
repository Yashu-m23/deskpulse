import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import { useAgentTicketsQuery } from '@/features/agent-tickets/hooks/useAgentTicketsQuery';

const listAgentTicketsMock = vi.fn();
vi.mock('@/features/agent-tickets/api', () => ({
  listAgentTickets: (...args: unknown[]) => listAgentTicketsMock(...args),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe('useAgentTicketsQuery', () => {
  beforeEach(() => {
    listAgentTicketsMock.mockResolvedValue({ items: [], total: 0 });
    useAuthStore.setState({ token: 'token' });
  });

  it('calls listAgentTickets with filters', async () => {
    const { result } = renderHook(
      () => useAgentTicketsQuery({ status: 'ASSIGNED', priority: 'P2', category: 'SOFTWARE' }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listAgentTicketsMock).toHaveBeenCalledWith(
      { status: 'ASSIGNED', priority: 'P2', category: 'SOFTWARE' },
      'token'
    );
  });
});
