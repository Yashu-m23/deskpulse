import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';

import { TicketCreateContainer } from '@/features/employee-tickets/containers/TicketCreateContainer';

vi.mock('@/api/kb', () => ({
  suggestKbArticles: vi.fn(async () => ({ items: [], total: 0 })),
}));

const createTicketMock = vi.fn();
vi.mock('@/api/tickets', () => ({
  createTicket: (...args: unknown[]) => createTicketMock(...args),
}));

beforeEach(() => {
  createTicketMock.mockReset();
  useAuthStore.setState({
    token: 'token',
    userId: 1,
    employeeId: 'EMP-0001',
    email: 'user@company.com',
    storedRole: 'EMPLOYEE',
    activeRole: 'EMPLOYEE',
    isAuthenticated: true,
  });
});

describe('TicketCreateContainer', () => {
  it('submits ticket with full payload', async () => {
    createTicketMock.mockResolvedValueOnce({ id: 10 });
    renderWithProviders(<TicketCreateContainer />, '/employee/tickets/new');

    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Subject'), 'Laptop broken');
    await user.type(screen.getByLabelText('Description'), 'Screen flickers');

    await user.click(screen.getByRole('button', { name: 'Submit ticket' }));

    await waitFor(() => {
      expect(createTicketMock).toHaveBeenCalledWith(
        {
          employee_id: 'EMP-0001',
          category: 'HARDWARE',
          subject: 'Laptop broken',
          description: 'Screen flickers',
          kb_acknowledged: false,
        },
        'token'
      );
    });
  });

  it('shows acknowledgement when 409 returned with empty suggestions', async () => {
    createTicketMock.mockRejectedValueOnce(
      new ApiError('KB required', 409, {
        message: 'KB suggestions must be reviewed before submitting.',
        requires_kb_ack: true,
        kb_suggestions: [],
      })
    );

    renderWithProviders(<TicketCreateContainer />, '/employee/tickets/new');

    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Subject'), 'VPN issue');
    await user.type(screen.getByLabelText('Description'), 'VPN not connecting');
    await user.click(screen.getByRole('button', { name: 'Submit ticket' }));

    expect(await screen.findByLabelText('Proceed anyway')).toBeVisible();
  });
});
