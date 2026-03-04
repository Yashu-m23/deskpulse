import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';

import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { LeadTicketListContainer } from '@/features/lead-tickets';

vi.mock('@/features/lead-tickets/api', () => ({
  listTeamTickets: vi.fn(async () => ({
    items: [
      {
        id: 5,
        ticket_number: 'TCK-0005',
        requester_id: 10,
        category: 'NETWORK',
        priority: 'P1',
        status: 'OPEN',
        assigned_agent_id: null,
        subject: 'Network outage',
        description: 'Office down',
        due_response_at: '2026-03-03T12:00:00Z',
        due_resolution_at: '2026-03-03T18:00:00Z',
        first_response_at: null,
        resolved_at: null,
        closed_at: null,
        created_at: '2026-03-03T09:00:00Z',
        updated_at: '2026-03-03T09:30:00Z',
        response_breached: true,
        resolution_breached: false,
      },
    ],
    total: 1,
  })),
  getTicket: vi.fn(),
  listTicketMessages: vi.fn(),
  assignTicket: vi.fn(),
  listTeamAgents: vi.fn(),
  addLeadTicketMessage: vi.fn(),
}));

describe('Lead tickets integration', () => {
  it('renders summary cards and ticket list', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(new Date('2026-03-03T10:00:00Z').getTime());

    useAuthStore.setState({
      token: 'token',
      userId: 7,
      employeeId: 'EMP-0007',
      email: 'lead@company.com',
      storedRole: 'TEAM_LEAD',
      activeRole: 'TEAM_LEAD',
      isAuthenticated: true,
    });

    renderWithProviders(<LeadTicketListContainer />);

    expect(await screen.findByText('Team tickets')).toBeInTheDocument();

    const breachedButton = screen.getByRole('button', { name: /Breached/i });
    expect(within(breachedButton).getByText('1')).toBeInTheDocument();
  });
});
