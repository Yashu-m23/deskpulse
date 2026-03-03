import { Button } from '@/design-system';
import type { TicketRead } from '../types';
import { formatDateTime } from '../utils';
import { PriorityTag } from './PriorityTag';
import { TicketStatusTag } from './TicketStatusTag';

import './TicketHeader.scss';

interface TicketHeaderProps {
  ticket: TicketRead;
  onBack: () => void;
}

export const TicketHeader = ({ ticket, onBack }: TicketHeaderProps) => (
  <div className="ticket-header">
    <div>
      <p className="ticket-header__eyebrow">Ticket {ticket.ticket_number}</p>
      <h1>{ticket.subject}</h1>
      <p className="ticket-header__meta">
        Assigned to{' '}
        {ticket.assigned_agent_name
          ? `${ticket.assigned_agent_name}${
              ticket.assigned_agent_employee_id
                ? ` (${ticket.assigned_agent_employee_id})`
                : ''
            }`
          : 'Unassigned'}
      </p>
      <p className="ticket-header__meta">
        Created {formatDateTime(ticket.created_at)} | Updated {formatDateTime(ticket.updated_at)}
      </p>
    </div>
    <div className="ticket-header__actions">
      <Button kind="ghost" size="sm" onClick={onBack}>
        Back to tickets
      </Button>
    </div>
    <div className="ticket-header__tags">
      <PriorityTag priority={ticket.priority} />
      <TicketStatusTag status={ticket.status} />
    </div>
  </div>
);
