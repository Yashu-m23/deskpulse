import { DataTable, Tag } from '@/design-system';
import { formatDateTime } from '@/features/employee-tickets/utils';

import type { TicketAssignmentWithUserRead } from '../types';

import './TicketAssignmentHistoryTable.scss';

interface TicketAssignmentHistoryTableProps {
  assignments: TicketAssignmentWithUserRead[];
}

const columns = [
  { key: 'assigned_to', header: 'Assigned to' },
  { key: 'assigned_at', header: 'Assigned at' },
  { key: 'unassigned_at', header: 'Unassigned at' },
];

export const TicketAssignmentHistoryTable = ({ assignments }: TicketAssignmentHistoryTableProps) => {
  const rows = assignments.map(assignment => ({
    id: String(assignment.id),
    assigned_to: `${assignment.assigned_to_user.first_name} ${assignment.assigned_to_user.last_name}${
      assignment.assigned_to_user.employee_id
        ? ` (${assignment.assigned_to_user.employee_id})`
        : ''
    }`,
    assigned_at: assignment.assigned_at,
    unassigned_at: assignment.unassigned_at,
  }));

  return (
    <div className="ticket-assignment-history">
      <DataTable
        title="Reassignment history"
        description="Latest 10 assignments for this ticket."
        columns={columns}
        rows={rows}
        renderCell={(row, column) => {
          if (column.key === 'assigned_at') {
            return formatDateTime(row.assigned_at as string);
          }
          if (column.key === 'unassigned_at') {
            if (row.unassigned_at) {
              return formatDateTime(row.unassigned_at as string);
            }
            return <Tag type="green">Current</Tag>;
          }
          return row[column.key] as string;
        }}
      />
    </div>
  );
};
