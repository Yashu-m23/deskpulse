import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { TicketDetailView } from '@/features/employee-tickets/components';

const ticket = {
  id: 1,
  ticket_number: 'TCK-0001',
  requester_id: 10,
  category: 'SOFTWARE',
  priority: 'P3',
  status: 'CLOSED',
  assigned_agent_id: null,
  subject: 'VPN issue',
  description: 'VPN not connecting',
  due_response_at: '2026-03-01T10:00:00Z',
  due_resolution_at: '2026-03-02T10:00:00Z',
  created_at: '2026-03-01T09:00:00Z',
  updated_at: '2026-03-01T09:00:00Z',
  response_breached: false,
  resolution_breached: false,
};

describe('TicketDetailView satisfaction', () => {
  it('disables rate button when satisfaction exists', () => {
    render(
      <TicketDetailView
        ticket={ticket}
        messages={[]}
        isLoading={false}
        error={null}
        onBack={() => {}}
        showRateSupport
        onRateSupport={() => {}}
        isRateDisabled
        rateLabel="Feedback submitted"
        satisfaction={{
          ticket_id: 1,
          ticket_number: 'TCK-0001',
          subject: 'VPN issue',
          status: 'CLOSED',
          requester_id: 10,
          assignee_id: null,
          assignee_name: null,
          rating: 4,
          comment: 'Great help',
          submitted_by: 10,
          submitted_at: '2026-03-01T10:00:00Z',
        }}
        replyValue=""
        onReplyChange={() => {}}
        onReplySubmit={() => {}}
        isSubmitting={false}
      />
    );

    expect(screen.getByRole('button', { name: 'Feedback submitted' })).toBeDisabled();
    expect(screen.getByText('Satisfaction response')).toBeInTheDocument();
  });
});
