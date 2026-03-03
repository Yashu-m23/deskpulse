import {
  Button,
  Dropdown,
  InlineLoading,
  InlineNotification,
} from '@/design-system';

import type { TicketMessageRead, TicketRead, TicketStatus, TicketStatusOption } from '../types';
import { TicketHeader, TicketMessageComposer, TicketMessageThread } from '@/features/employee-tickets/components';

import './AgentTicketDetailView.scss';

interface AgentTicketDetailViewProps {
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
  internalNoteChecked: boolean;
  onInternalNoteChange: (checked: boolean) => void;
  statusOptions: TicketStatusOption[];
  selectedStatus: TicketStatus;
  onStatusChange: (status: TicketStatus) => void;
  onStatusUpdate: () => void;
  isUpdatingStatus: boolean;
  statusError?: string | null;
  isUpdateDisabled: boolean;
}

export const AgentTicketDetailView = ({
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
  internalNoteChecked,
  onInternalNoteChange,
  statusOptions,
  selectedStatus,
  onStatusChange,
  onStatusUpdate,
  isUpdatingStatus,
  statusError,
  isUpdateDisabled,
}: AgentTicketDetailViewProps) => {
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
    <div className="agent-ticket-detail">
      <TicketHeader ticket={ticket} onBack={onBack} />

      <section className="agent-ticket-detail__section">
        <h2>Requester</h2>
        <p className="agent-ticket-detail__requester">
          {ticket.requester_name
            ? `${ticket.requester_name}${
                ticket.requester_employee_id ? ` (${ticket.requester_employee_id})` : ''
              }`
            : `Employee #${ticket.requester_id}`}
        </p>
      </section>

      <section className="agent-ticket-detail__section">
        <h2>Status</h2>
        <div className="agent-ticket-detail__status">
          <Dropdown<TicketStatusOption>
            id="agent-ticket-status"
            titleText="Update status"
            label="Choose status"
            items={statusOptions}
            itemToString={item => (item ? item.label : '')}
            selectedItem={statusOptions.find(option => option.value === selectedStatus)}
            onChange={({ selectedItem }) => {
              if (selectedItem) {
                onStatusChange((selectedItem as TicketStatusOption).value);
              }
            }}
            disabled={statusOptions.length === 0}
          />
          <Button
            onClick={onStatusUpdate}
            disabled={isUpdateDisabled || statusOptions.length === 0}
          >
            {isUpdatingStatus ? 'Updating...' : 'Update status'}
          </Button>
        </div>
        {statusError ? (
          <InlineNotification
            kind="error"
            title="Unable to update status"
            subtitle={statusError}
            lowContrast
          />
        ) : null}
      </section>

      <section className="agent-ticket-detail__section">
        <h2>Conversation</h2>
        <TicketMessageThread
          messages={messages}
          showInternalNotes
          internalNoteLabel="Internal note"
        />
      </section>

      <section className="agent-ticket-detail__section">
        <TicketMessageComposer
          value={replyValue}
          onChange={onReplyChange}
          onSubmit={onReplySubmit}
          isSubmitting={isSubmitting}
          error={submitError}
          showInternalToggle
          internalNoteChecked={internalNoteChecked}
          onInternalNoteChange={onInternalNoteChange}
          submitLabel="Send update"
        />
      </section>
    </div>
  );
};
