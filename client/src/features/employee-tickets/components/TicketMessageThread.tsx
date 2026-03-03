import type { TicketMessageRead } from '../types';
import { formatDateTime } from '../utils';

import './TicketMessageThread.scss';

interface TicketMessageThreadProps {
  messages: TicketMessageRead[];
  emptyText?: string;
}

export const TicketMessageThread = ({
  messages,
  emptyText = 'No messages yet.',
}: TicketMessageThreadProps) => {
  if (messages.length === 0) {
    return <p className="ticket-thread__empty">{emptyText}</p>;
  }

  return (
    <div className="ticket-thread">
      {messages.map(message => (
        <div key={message.id} className="ticket-thread__card">
          <div className="ticket-thread__meta">
            <span>Sender #{message.sender_id}</span>
            <span>{formatDateTime(message.created_at)}</span>
          </div>
          <p>{message.message_body}</p>
        </div>
      ))}
    </div>
  );
};
