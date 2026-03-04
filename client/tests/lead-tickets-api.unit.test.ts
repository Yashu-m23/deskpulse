import { describe, expect, it, vi } from 'vitest';

import { assignTicket } from '@/features/lead-tickets/api';

const postJsonMock = vi.fn();

vi.mock('@/api/http', () => ({
  postJson: (...args: unknown[]) => postJsonMock(...args),
  getJson: vi.fn(),
}));

vi.mock('@/api/tickets', () => ({
  addTicketMessage: vi.fn(),
}));

describe('lead-tickets api', () => {
  it('assignTicket sends only assigned_agent_id', async () => {
    postJsonMock.mockResolvedValue({ id: 1 });

    await assignTicket(12, { assigned_agent_id: 42 }, 'token');

    expect(postJsonMock).toHaveBeenCalledWith(
      '/tickets/12/assign',
      { assigned_agent_id: 42 },
      'token'
    );
  });
});
