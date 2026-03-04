import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { SatisfactionSummaryContainer } from '@/features/satisfaction';

const mockHook = vi.fn();

const responsesHook = vi.fn();

vi.mock('@/features/satisfaction/hooks', () => ({
  useSatisfactionSummaryQuery: () => mockHook(),
  useSatisfactionResponsesQuery: () => responsesHook(),
}));

describe('SatisfactionSummaryContainer', () => {
  it('uses fallback labels for assignees', () => {
    mockHook.mockReturnValue({
      data: {
        items: [
          {
            assignee_id: null,
            assignee_name: null,
            average_rating: 4.4,
            total_responses: 2,
          },
          {
            assignee_id: 12,
            assignee_name: null,
            average_rating: 3.9,
            total_responses: 5,
          },
        ],
        total: 2,
      },
      isLoading: false,
      error: null,
    });
    responsesHook.mockReturnValue({
      data: { items: [], total: 0 },
      isLoading: false,
      error: null,
    });

    render(<SatisfactionSummaryContainer title="Satisfaction" subtitle="IT Admin" />);

    expect(screen.getByText('Unassigned')).toBeInTheDocument();
    expect(screen.getByText('Agent #12')).toBeInTheDocument();
  });
});
