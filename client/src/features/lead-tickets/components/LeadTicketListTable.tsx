import { Button } from '@/design-system';
import { DataTable, type DataTableColumn, type DataTableRow } from '@/design-system';

import type { TicketRead } from '../types';
import { formatDateTime } from '@/features/employee-tickets/utils';
import { PriorityTag } from '@/features/employee-tickets/components/PriorityTag';
import { TicketStatusTag } from '@/features/employee-tickets/components/TicketStatusTag';
import { SlaBadge } from '@/features/employee-tickets/components/SlaBadge';

import './LeadTicketListTable.scss';

interface LeadTicketListTableProps {
  tickets: TicketRead[];
  onView: (ticketId: number) => void;
}

const columns: DataTableColumn[] = [
  { key: 'ticket_number', header: 'Ticket' },
  { key: 'subject', header: 'Subject' },
  { key: 'requester', header: 'Requester' },
  { key: 'assignee', header: 'Assignee' },
  { key: 'priority', header: 'Priority' },
  { key: 'status', header: 'Status' },
  { key: 'sla', header: 'SLA' },
  { key: 'updated_at', header: 'Updated' },
  { key: 'actions', header: '' },
];

export const LeadTicketListTable = ({ tickets, onView }: LeadTicketListTableProps) => {
  const ticketById = new Map(tickets.map(ticket => [ticket.id, ticket]));
  const rows: DataTableRow[] = tickets.map(ticket => ({
    id: ticket.id,
    ticket_number: ticket.ticket_number,
    subject: ticket.subject,
    requester: ticket.id,
    assignee: ticket.id,
    priority: ticket.priority,
    status: ticket.status,
    sla: ticket.id,
    updated_at: ticket.updated_at,
    actions: ticket.id,
  }));

  return (
    <div className="lead-ticket-list-table">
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
          if (column.key === 'requester') {
            const ticket = ticketById.get(row.requester as number);
            if (!ticket) {
              return '—';
            }
            return ticket.requester_name
              ? `${ticket.requester_name}${
                  ticket.requester_employee_id ? ` (${ticket.requester_employee_id})` : ''
                }`
              : `Employee #${ticket.requester_id}`;
          }
          if (column.key === 'assignee') {
            const ticket = ticketById.get(row.assignee as number);
            if (!ticket) {
              return '—';
            }
            return ticket.assigned_agent_name
              ? `${ticket.assigned_agent_name}${
                  ticket.assigned_agent_employee_id ? ` (${ticket.assigned_agent_employee_id})` : ''
                }`
              : 'Unassigned';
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
