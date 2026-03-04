import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { SatisfactionSurveyView } from '@/features/satisfaction/components';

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

describe('SatisfactionSurveyView', () => {
  it('disables submit when rating missing', () => {
    render(
      <SatisfactionSurveyView
        ticket={ticket}
        isLoading={false}
        error={null}
        rating={0}
        comment=""
        onRatingChange={() => {}}
        onCommentChange={() => {}}
        onSubmit={() => {}}
        isSubmitting={false}
        submitError={null}
        submitSuccess={false}
        isFormDisabled={false}
        eligibilityMessage={null}
        onBack={() => {}}
        maxCommentLength={500}
      />
    );

    expect(screen.getByRole('button', { name: 'Submit feedback' })).toBeDisabled();
  });

  it('shows eligibility message and disables form', () => {
    render(
      <SatisfactionSurveyView
        ticket={{ ...ticket, status: 'OPEN' }}
        isLoading={false}
        error={null}
        rating={3}
        comment=""
        onRatingChange={() => {}}
        onCommentChange={() => {}}
        onSubmit={() => {}}
        isSubmitting={false}
        submitError={null}
        submitSuccess={false}
        isFormDisabled
        eligibilityMessage="Satisfaction surveys are available once your ticket is resolved or closed."
        onBack={() => {}}
        maxCommentLength={500}
      />
    );

    expect(screen.getByText('Survey unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit feedback' })).toBeDisabled();
  });

  it('shows success state after submission', () => {
    render(
      <SatisfactionSurveyView
        ticket={ticket}
        isLoading={false}
        error={null}
        rating={5}
        comment=""
        onRatingChange={() => {}}
        onCommentChange={() => {}}
        onSubmit={() => {}}
        isSubmitting={false}
        submitError={null}
        submitSuccess
        isFormDisabled
        eligibilityMessage={null}
        onBack={() => {}}
        maxCommentLength={500}
      />
    );

    expect(screen.getByText('Thanks for your feedback!')).toBeInTheDocument();
  });
});
