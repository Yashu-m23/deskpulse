import { InlineLoading, InlineNotification } from '@/design-system';

import type { TicketMessageRead, TicketRead } from '../types';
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
