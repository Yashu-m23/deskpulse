import { Button, InlineNotification } from '@/design-system';
import type { TicketRead } from '../types';
import { EmptyState } from './EmptyState';
import { TicketListTable } from './TicketListTable';

import './TicketListView.scss';

interface TicketListViewProps {
  tickets: TicketRead[];
  error?: string | null;
  onCreate: () => void;
  onView: (ticketId: number) => void;
}

export const TicketListView = ({ tickets, error, onCreate, onView }: TicketListViewProps) => (
  <div className="ticket-list">
    <div className="ticket-list__header">
      <div>
        <p className="ticket-list__eyebrow">Employee Desk</p>
        <h1>My tickets</h1>
        <p className="ticket-list__subtitle">Track updates and reply to open tickets.</p>
      </div>
      <Button onClick={onCreate}>New ticket</Button>
    </div>

    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to load tickets"
        subtitle={error}
        lowContrast
      />
    ) : null}

    {tickets.length === 0 && !error ? (
      <EmptyState
        title="No tickets yet"
        description="Create your first ticket to start tracking IT support requests."
        action={<Button onClick={onCreate}>Create ticket</Button>}
      />
    ) : null}

    {tickets.length > 0 ? <TicketListTable tickets={tickets} onView={onView} /> : null}
  </div>
);
