import { DataTable, Tag } from '@/design-system';
import type { AssetAssignmentWithUserRead } from '../types';
import { formatDateTime } from './formatters';

import './AssetAssignmentHistoryTable.scss';

interface AssetAssignmentHistoryTableProps {
  assignments: AssetAssignmentWithUserRead[];
}

const columns = [
  { key: 'assigned_to', header: 'Assigned to' },
  { key: 'assigned_at', header: 'Assigned at' },
  { key: 'returned_at', header: 'Returned at' },
];

export const AssetAssignmentHistoryTable = ({ assignments }: AssetAssignmentHistoryTableProps) => {
  const rows = assignments.map(assignment => ({
    id: String(assignment.id),
    assigned_to: `${assignment.assigned_to_user.first_name} ${assignment.assigned_to_user.last_name}`,
    assigned_at: assignment.assigned_at,
    returned_at: assignment.returned_at,
  }));

  return (
    <div className="asset-assignment-history">
      <DataTable
        title="Assignment history"
        description="Track who has used this asset."
        columns={columns}
        rows={rows}
        renderCell={(row, column) => {
          if (column.key === 'assigned_at') {
            return formatDateTime(row.assigned_at as string);
          }
          if (column.key === 'returned_at') {
            if (row.returned_at) {
              return formatDateTime(row.returned_at as string);
            }
            return <Tag type="green">Active</Tag>;
          }
          return row[column.key] as string;
        }}
      />
    </div>
  );
};
