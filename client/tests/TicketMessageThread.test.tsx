import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';

import { renderWithProviders } from '@/test-utils';

import { TicketMessageThread } from '@/features/employee-tickets/components/TicketMessageThread';

const messages = [
  {
    id: 1,
    ticket_id: 10,
    sender_id: 2,
    message_body: 'External update',
    is_internal_note: false,
    created_at: '2026-03-03T09:00:00Z',
  },
  {
    id: 2,
    ticket_id: 10,
    sender_id: 3,
    message_body: 'Internal note',
    is_internal_note: true,
    created_at: '2026-03-03T10:00:00Z',
  },
];

describe('TicketMessageThread', () => {
  it('hides internal notes by default', () => {
    renderWithProviders(<TicketMessageThread messages={messages} />);

    expect(screen.getByText('External update')).toBeInTheDocument();
    expect(screen.queryByText('Internal note')).not.toBeInTheDocument();
  });

  it('shows internal notes when enabled', () => {
    renderWithProviders(<TicketMessageThread messages={messages} showInternalNotes />);

    expect(screen.getByText('External update')).toBeInTheDocument();
    expect(screen.getAllByText('Internal note')).toHaveLength(2);
  });
});
