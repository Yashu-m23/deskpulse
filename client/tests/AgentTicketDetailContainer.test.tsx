import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { Route, Routes } from 'react-router-dom';

import { AgentTicketDetailContainer } from '@/features/agent-tickets/containers/AgentTicketDetailContainer';

const getTicketMock = vi.fn();
const listTicketMessagesMock = vi.fn();
const addAgentTicketMessageMock = vi.fn();
const updateTicketStatusMock = vi.fn();

vi.mock('@/api/tickets', () => ({
  getTicket: (...args: unknown[]) => getTicketMock(...args),
  listTicketMessages: (...args: unknown[]) => listTicketMessagesMock(...args),
}));

vi.mock('@/features/agent-tickets/api', () => ({
  addAgentTicketMessage: (...args: unknown[]) => addAgentTicketMessageMock(...args),
  updateTicketStatus: (...args: unknown[]) => updateTicketStatusMock(...args),
  listAgentTickets: vi.fn(),
}));

beforeEach(() => {
  getTicketMock.mockResolvedValue({
    id: 1,
    ticket_number: 'TCK-0001',
    requester_id: 10,
    requester_name: 'Ava Ng',
    requester_employee_id: 'EMP-0010',
    category: 'SOFTWARE',
    priority: 'P2',
    status: 'ASSIGNED',
    assigned_agent_id: 2,
    subject: 'VPN issue',
    description: 'VPN not connecting',
    due_response_at: '2026-03-03T10:00:00Z',
    due_resolution_at: '2026-03-04T10:00:00Z',
    first_response_at: null,
    resolved_at: null,
    closed_at: null,
    created_at: '2026-03-03T09:00:00Z',
    updated_at: '2026-03-03T09:30:00Z',
    response_breached: false,
    resolution_breached: false,
  });
  listTicketMessagesMock.mockResolvedValue({ items: [], total: 0 });
  addAgentTicketMessageMock.mockResolvedValue({ id: 99 });
  updateTicketStatusMock.mockResolvedValue({ id: 1 });
  useAuthStore.setState({
    token: 'token',
    userId: 2,
    employeeId: 'EMP-0002',
    email: 'agent@company.com',
    storedRole: 'SUPPORT_AGENT',
    activeRole: 'SUPPORT_AGENT',
    isAuthenticated: true,
  });
});

describe('AgentTicketDetailContainer', () => {
  it('disables status update when unchanged', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/agent/tickets/:ticketId" element={<AgentTicketDetailContainer />} />
      </Routes>,
      '/agent/tickets/1'
    );

    await waitFor(() => {
      expect(screen.getByText('Status')).toBeInTheDocument();
    });

    const updateButton = screen.getByRole('button', { name: 'Update status' });
    expect(updateButton).toBeDisabled();
  });

  it('submits internal note payload', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/agent/tickets/:ticketId" element={<AgentTicketDetailContainer />} />
      </Routes>,
      '/agent/tickets/1'
    );

    await waitFor(() => {
      expect(screen.getByText('Conversation')).toBeInTheDocument();
    });

    const checkbox = screen.getByLabelText('Internal note (not visible to requester)');
    await user.click(checkbox);
    await user.type(screen.getByLabelText('Add a reply'), 'Internal update');
    await user.click(screen.getByRole('button', { name: 'Send update' }));

    await waitFor(() => {
      expect(addAgentTicketMessageMock).toHaveBeenCalledWith(
        1,
        {
          sender_id: 2,
          message_body: 'Internal update',
          is_internal_note: true,
        },
        'token'
      );
    });
  });
});
