import { Tag } from '@/design-system';
import type { TicketRead } from '../types';
import { formatRelativeTime } from '../utils';

interface SlaBadgeProps {
  ticket: TicketRead;
}

export const SlaBadge = ({ ticket }: SlaBadgeProps) => {
  if (ticket.response_breached) {
    return (
      <Tag type="red" size="sm">
        Response breached
      </Tag>
    );
  }

  if (ticket.resolution_breached) {
    return (
      <Tag type="red" size="sm">
        Resolution breached
      </Tag>
    );
  }

  if (!ticket.first_response_at) {
    return (
      <Tag type="blue" size="sm">
        Response due {formatRelativeTime(ticket.due_response_at)}
      </Tag>
    );
  }

  return (
    <Tag type="teal" size="sm">
      Resolution due {formatRelativeTime(ticket.due_resolution_at)}
    </Tag>
  );
};
