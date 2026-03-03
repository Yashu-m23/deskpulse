import { Button } from '@/design-system';
import { DataTable, type DataTableColumn, type DataTableRow } from '@/design-system';

import type { TicketRead } from '../types';
import { formatDateTime } from '../utils';
import { PriorityTag } from './PriorityTag';
import { TicketStatusTag } from './TicketStatusTag';
import { SlaBadge } from './SlaBadge';

import './TicketListTable.scss';

interface TicketListTableProps {
  tickets: TicketRead[];
  onView: (ticketId: number) => void;
}

const columns: DataTableColumn[] = [
  { key: 'ticket_number', header: 'Ticket' },
  { key: 'subject', header: 'Subject' },
  { key: 'category', header: 'Category' },
  { key: 'priority', header: 'Priority' },
  { key: 'status', header: 'Status' },
  { key: 'sla', header: 'SLA' },
  { key: 'updated_at', header: 'Updated' },
  { key: 'actions', header: '' },
];

export const TicketListTable = ({ tickets, onView }: TicketListTableProps) => {
  const ticketById = new Map(tickets.map(ticket => [ticket.id, ticket]));
  const rows: DataTableRow[] = tickets.map(ticket => ({
    id: ticket.id,
    ticket_number: ticket.ticket_number,
    subject: ticket.subject,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    sla: ticket.id,
    updated_at: ticket.updated_at,
    actions: ticket.id,
  }));

  return (
    <div className="ticket-list-table">
      <DataTable
        columns={columns}
        rows={rows}
        renderCell={(row, column) => {
          if (column.key === 'priority') {
            return <PriorityTag priority={row.priority as TicketRead['priority']} />;
          }
          if (column.key === 'status') {
            return <TicketStatusTag status={row.status as TicketRead['status']} />;
          }
          if (column.key === 'sla') {
            const ticket = ticketById.get(row.sla as number);
            return ticket ? <SlaBadge ticket={ticket} /> : '—';
          }
          if (column.key === 'updated_at') {
            return formatDateTime(row.updated_at as string);
          }
          if (column.key === 'actions') {
            return (
              <Button kind="ghost" size="sm" onClick={() => onView(row.actions as number)}>
                View
              </Button>
            );
          }
          return row[column.key];
        }}
      />
    </div>
  );
};
