import { Locked } from '@carbon/icons-react';

import { Tag } from '@/design-system';

import type { TicketMessageRead } from '../types';
import { formatDateTime } from '../utils';

import './TicketMessageThread.scss';

interface TicketMessageThreadProps {
  messages: TicketMessageRead[];
  emptyText?: string;
  showInternalNotes?: boolean;
  internalNoteLabel?: string;
}

export const TicketMessageThread = ({
  messages,
  emptyText = 'No messages yet.',
  showInternalNotes = false,
  internalNoteLabel = 'Internal note',
}: TicketMessageThreadProps) => {
  const visibleMessages = showInternalNotes
    ? messages
    : messages.filter(message => !message.is_internal_note);

  if (visibleMessages.length === 0) {
    return <p className="ticket-thread__empty">{emptyText}</p>;
  }

  return (
    <div className="ticket-thread">
      {visibleMessages.map(message => (
        <div
          key={message.id}
          className={`ticket-thread__card${
            message.is_internal_note ? ' ticket-thread__card--internal' : ''
          }`}
        >
          <div className="ticket-thread__meta">
            <span>Sender #{message.sender_id}</span>
            <span>{formatDateTime(message.created_at)}</span>
          </div>
          {message.is_internal_note ? (
            <div className="ticket-thread__internal">
              <Locked size={16} />
              <Tag type="cool-gray" size="sm">
                {internalNoteLabel}
              </Tag>
            </div>
          ) : null}
          <p>{message.message_body}</p>
        </div>
      ))}
    </div>
  );
};
