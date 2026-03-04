import { InlineNotification } from '@/design-system';
import { DataTable, DataTableSkeleton } from '@/design-system';
import { EmptyState } from '@/features/employee-tickets/components';

import type { SatisfactionResponseRow, SatisfactionSummaryRow } from '../types';
import { StarRatingDisplay } from './StarRatingDisplay';

import './SatisfactionSummaryView.scss';

interface SatisfactionSummaryViewProps {
  rows: SatisfactionSummaryRow[];
  responseRows: SatisfactionResponseRow[];
  isLoading: boolean;
  isResponsesLoading: boolean;
  error?: string | null;
  title: string;
  subtitle: string;
  onSelectResponse: (response: SatisfactionResponseRow) => void;
}

export const SatisfactionSummaryView = ({
  rows,
  responseRows,
  isLoading,
  isResponsesLoading,
  error,
  title,
  subtitle,
  onSelectResponse,
}: SatisfactionSummaryViewProps) => (
  <div className="satisfaction-summary">
    <div className="satisfaction-summary__header">
      <div>
        <p className="satisfaction-summary__eyebrow">{subtitle}</p>
        <h1>{title}</h1>
        <p className="satisfaction-summary__subtitle">
          Average rating and response count by assignee.
        </p>
      </div>
    </div>

    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to load satisfaction summary"
        subtitle={error}
        lowContrast
      />
    ) : null}

    {isLoading ? <DataTableSkeleton columnCount={3} rowCount={5} /> : null}

    {!isLoading && rows.length === 0 && !error ? (
      <EmptyState title="No satisfaction data yet" description="Check back once surveys come in." />
    ) : null}

    {!isLoading && rows.length > 0 ? (
      <DataTable
        title="Satisfaction summary"
        columns={[
          { key: 'assignee', header: 'Assignee', width: '45%' },
          { key: 'average', header: 'Avg rating', width: '35%' },
          { key: 'responses', header: 'Responses', width: '20%' },
        ]}
        rows={rows.map(row => ({
          id: row.id,
          assignee: row.assigneeLabel,
          average: (
            <div className="satisfaction-summary__rating">
              <StarRatingDisplay value={row.averageRating} />
              <span>{row.averageRating.toFixed(1)}</span>
            </div>
          ),
          responses: row.totalResponses,
        }))}
      />
    ) : null}

    <section className="satisfaction-summary__responses">
      <h2>Satisfaction responses</h2>
      {isResponsesLoading ? <DataTableSkeleton columnCount={4} rowCount={5} /> : null}
      {!isResponsesLoading && responseRows.length === 0 ? (
        <EmptyState
          title="No responses yet"
          description="Individual responses will appear here once employees submit feedback."
        />
      ) : null}
      {!isResponsesLoading && responseRows.length > 0 ? (
        <DataTable
          title="Responses"
          columns={[
            { key: 'ticket', header: 'Ticket', width: '30%' },
            { key: 'assignee', header: 'Assignee', width: '25%' },
            { key: 'rating', header: 'Rating', width: '20%' },
            { key: 'submitted', header: 'Submitted', width: '25%' },
          ]}
          rows={responseRows.map(row => ({
            id: row.id,
            ticket: `${row.ticketNumber} — ${row.subject}`,
            assignee: row.assigneeLabel,
            rating: (
              <div className="satisfaction-summary__rating">
                <StarRatingDisplay value={row.rating} />
                <span>{row.rating.toFixed(1)}</span>
              </div>
            ),
            submitted: row.submittedAt,
          }))}
          onRowClick={row => {
            const selected = responseRows.find(item => item.id === String(row.id));
            if (selected) {
              onSelectResponse(selected);
            }
          }}
        />
      ) : null}
    </section>
  </div>
);
