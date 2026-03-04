import { useMemo, useState } from 'react';

import { ApiError } from '@/api/http';
import { useSatisfactionResponsesQuery, useSatisfactionSummaryQuery } from '../hooks';
import { SatisfactionResponseDrawer, SatisfactionSummaryView } from '../components';
import type { SatisfactionResponseRow, SatisfactionSummaryRow } from '../types';

interface SatisfactionSummaryContainerProps {
  title: string;
  subtitle: string;
}

const buildAssigneeLabel = (assigneeId: number | null, assigneeName?: string | null) => {
  if (assigneeId === null) {
    return 'Unassigned';
  }
  if (!assigneeName) {
    return `Agent #${assigneeId}`;
  }
  return assigneeName;
};

export const SatisfactionSummaryContainer = ({
  title,
  subtitle,
}: SatisfactionSummaryContainerProps) => {
  const { data, isLoading, error } = useSatisfactionSummaryQuery();
  const responsesQuery = useSatisfactionResponsesQuery();
  const [selectedResponse, setSelectedResponse] = useState<SatisfactionResponseRow | null>(null);

  const rows = useMemo<SatisfactionSummaryRow[]>(
    () =>
      (data?.items ?? [])
        .map(item => ({
          id: String(item.assignee_id ?? 'unassigned'),
          assigneeLabel: buildAssigneeLabel(item.assignee_id, item.assignee_name),
          averageRating: item.average_rating,
          totalResponses: item.total_responses,
        }))
        .sort((a, b) => b.totalResponses - a.totalResponses),
    [data?.items]
  );

  const responseRows = useMemo<SatisfactionResponseRow[]>(
    () =>
      (responsesQuery.data?.items ?? []).map(item => ({
        id: String(item.ticket_id),
        ticketNumber: item.ticket_number,
        subject: item.subject,
        assigneeLabel: buildAssigneeLabel(item.assignee_id, item.assignee_name),
        rating: item.rating,
        comment: item.comment,
        submittedAt: new Intl.DateTimeFormat('en-US', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(item.submitted_at)),
      })),
    [responsesQuery.data?.items]
  );

  const errorMessage =
    error instanceof ApiError ? error.message : error ? 'Unable to load summary.' : null;

  return (
    <>
      <SatisfactionSummaryView
        rows={rows}
        responseRows={responseRows}
        isLoading={isLoading}
        isResponsesLoading={responsesQuery.isLoading}
        error={errorMessage}
        title={title}
        subtitle={subtitle}
        onSelectResponse={setSelectedResponse}
      />
      <SatisfactionResponseDrawer
        open={Boolean(selectedResponse)}
        response={selectedResponse}
        onClose={() => setSelectedResponse(null)}
      />
    </>
  );
};
