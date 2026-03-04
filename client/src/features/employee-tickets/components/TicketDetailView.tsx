import { Button, InlineLoading, InlineNotification } from '@/design-system';

import type { TicketMessageRead, TicketRead } from '../types';
import type { TicketSatisfactionDetail } from '@/api/satisfaction';
import { TicketHeader } from './TicketHeader';
import { TicketMessageComposer } from './TicketMessageComposer';
import { TicketMessageThread } from './TicketMessageThread';

import './TicketDetailView.scss';

interface TicketDetailViewProps {
  ticket?: TicketRead | null;
  messages: TicketMessageRead[];
  isLoading: boolean;
  error?: string | null;
  onBack: () => void;
  showRateSupport?: boolean;
  onRateSupport?: () => void;
  isRateDisabled?: boolean;
  rateLabel?: string;
  satisfaction?: TicketSatisfactionDetail | null;
  replyValue: string;
  onReplyChange: (value: string) => void;
  onReplySubmit: () => void;
  isSubmitting: boolean;
  submitError?: string | null;
}

export const TicketDetailView = ({
  ticket,
  messages,
  isLoading,
  error,
  onBack,
  showRateSupport = false,
  onRateSupport,
  isRateDisabled = false,
  rateLabel = 'Rate support',
  satisfaction,
  replyValue,
  onReplyChange,
  onReplySubmit,
  isSubmitting,
  submitError,
}: TicketDetailViewProps) => {
  if (isLoading && !ticket) {
    return <InlineLoading status="active" description="Loading ticket" />;
  }

  if (error) {
    return (
      <InlineNotification kind="error" title="Unable to load ticket" subtitle={error} lowContrast />
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <div className="ticket-detail">
      <TicketHeader ticket={ticket} onBack={onBack} />

      {showRateSupport && onRateSupport ? (
        <section className="ticket-detail__section">
          <div className="ticket-detail__rate">
            <div>
              <p>How did we do? Share your feedback on this ticket.</p>
              {satisfaction ? (
                <p className="ticket-detail__rate-subtitle">
                  Feedback submitted: {satisfaction.rating} / 5
                </p>
              ) : null}
            </div>
            <Button
              kind="primary"
              size="sm"
              onClick={onRateSupport}
              disabled={isRateDisabled}
            >
              {rateLabel}
            </Button>
          </div>
        </section>
      ) : null}

      {satisfaction ? (
        <section className="ticket-detail__section">
          <h2>Satisfaction response</h2>
          <div className="ticket-detail__satisfaction">
            <p>
              <strong>Rating:</strong> {satisfaction.rating} / 5
            </p>
            <p>
              <strong>Comment:</strong>{' '}
              {satisfaction.comment ? satisfaction.comment : 'No additional comments.'}
            </p>
          </div>
        </section>
      ) : null}

      <section className="ticket-detail__section">
        <h2>Conversation</h2>
        <TicketMessageThread messages={messages} />
      </section>

      <section className="ticket-detail__section">
        <TicketMessageComposer
          value={replyValue}
          onChange={onReplyChange}
          onSubmit={onReplySubmit}
          isSubmitting={isSubmitting}
          error={submitError}
        />
      </section>
    </div>
  );
};
