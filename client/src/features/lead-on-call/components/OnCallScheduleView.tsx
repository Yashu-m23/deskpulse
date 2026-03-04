import { Button, InlineNotification, Tag } from '@/design-system';
import { DataTable, type DataTableColumn, type DataTableRow } from '@/design-system';

import type { OnCallShiftRead, TeamAgent } from '../types';
import { formatLocalDateTime, getShiftStatus } from '../utils';

import './OnCallScheduleView.scss';

const NOW = Date.now();

interface OnCallScheduleViewProps {
  shifts: OnCallShiftRead[];
  agents: TeamAgent[];
  error?: string | null;
  onCreate: () => void;
  onEdit: (shift: OnCallShiftRead) => void;
}

const columns: DataTableColumn[] = [
  { key: 'agent', header: 'Agent' },
  { key: 'starts_at', header: 'Starts' },
  { key: 'ends_at', header: 'Ends' },
  { key: 'status', header: 'Status' },
  { key: 'actions', header: '' },
];

export const OnCallScheduleView = ({
  shifts,
  agents,
  error,
  onCreate,
  onEdit,
}: OnCallScheduleViewProps) => {
  const agentById = new Map(agents.map(agent => [agent.id, agent]));
  const now = NOW;

  const rows: DataTableRow[] = shifts.map(shift => ({
    id: shift.id,
    agent: shift.agent_id,
    starts_at: shift.starts_at,
    ends_at: shift.ends_at,
    status: shift.id,
    actions: shift.id,
  }));

  return (
    <div className="on-call-schedule">
      <div className="on-call-schedule__header">
        <div>
          <p className="on-call-schedule__eyebrow">Team Lead</p>
          <h1>On-call schedule</h1>
          <p className="on-call-schedule__subtitle">Manage rotation coverage.</p>
        </div>
        <Button onClick={onCreate}>Add shift</Button>
      </div>

      {error ? (
        <InlineNotification
          kind="error"
          title="Unable to load on-call shifts"
          subtitle={error}
          lowContrast
        />
      ) : null}

      <DataTable
        columns={columns}
        rows={rows}
        renderCell={(row, column) => {
          if (column.key === 'agent') {
            const agent = agentById.get(row.agent as number);
            if (!agent) {
              return `Agent #${row.agent}`;
            }
            return `${agent.first_name} ${agent.last_name} (${agent.employee_id})`;
          }
          if (column.key === 'starts_at') {
            return formatLocalDateTime(row.starts_at as string);
          }
          if (column.key === 'ends_at') {
            return formatLocalDateTime(row.ends_at as string);
          }
          if (column.key === 'status') {
            const shift = shifts.find(item => item.id === row.status);
            if (!shift) {
              return '—';
            }
            const status = getShiftStatus(shift.starts_at, shift.ends_at, now);
            const tagType = status === 'Active' ? 'green' : status === 'Upcoming' ? 'blue' : 'gray';
            return (
              <Tag type={tagType as 'green' | 'blue' | 'gray'} size="sm">
                {status}
              </Tag>
            );
          }
          if (column.key === 'actions') {
            const shift = shifts.find(item => item.id === row.actions);
            if (!shift) {
              return null;
            }
            return (
              <Button kind="ghost" size="sm" onClick={() => onEdit(shift)}>
                Edit
              </Button>
            );
          }
          return row[column.key];
        }}
      />
    </div>
  );
};
