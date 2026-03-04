import { Dropdown, InlineNotification, Pagination } from '@/design-system';
import type { Category, Priority, TicketRead, TicketStatus } from '../types';
import { EmptyState } from '@/features/employee-tickets/components';
import { TicketListTable } from '@/features/employee-tickets/components';

import './AgentTicketListView.scss';

interface FilterOption<T> {
  label: string;
  value: T | null;
}

interface AgentTicketListViewProps {
  tickets: TicketRead[];
  total: number;
  page: number;
  pageSize: number;
  error?: string | null;
  status: TicketStatus | null;
  priority: Priority | null;
  category: Category | null;
  onStatusChange: (value: TicketStatus | null) => void;
  onPriorityChange: (value: Priority | null) => void;
  onCategoryChange: (value: Category | null) => void;
  onPageChange: (page: number, pageSize: number) => void;
  onView: (ticketId: number) => void;
}

const statusOptions: FilterOption<TicketStatus>[] = [
  { label: 'All statuses', value: null },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In progress', value: 'IN_PROGRESS' },
  { label: 'Awaiting user', value: 'AWAITING_USER' },
  { label: 'Resolved', value: 'RESOLVED' },
];

const priorityOptions: FilterOption<Priority>[] = [
  { label: 'All priorities', value: null },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
  { label: 'P3', value: 'P3' },
  { label: 'P4', value: 'P4' },
];

const categoryOptions: FilterOption<Category>[] = [
  { label: 'All categories', value: null },
  { label: 'Hardware', value: 'HARDWARE' },
  { label: 'Software', value: 'SOFTWARE' },
  { label: 'Network', value: 'NETWORK' },
  { label: 'Access', value: 'ACCESS' },
];

export const AgentTicketListView = ({
  tickets,
  total,
  page,
  pageSize,
  error,
  status,
  priority,
  category,
  onStatusChange,
  onPriorityChange,
  onCategoryChange,
  onPageChange,
  onView,
}: AgentTicketListViewProps) => (
  <div className="agent-ticket-list">
    <div className="agent-ticket-list__header">
      <div>
        <p className="agent-ticket-list__eyebrow">Support Agent</p>
        <h1>My queue</h1>
        <p className="agent-ticket-list__subtitle">Tickets assigned to you.</p>
      </div>
    </div>

    <div className="agent-ticket-list__filters">
      <Dropdown
        id="agent-filter-status"
        titleText="Status"
        label="Choose status"
        items={statusOptions}
        itemToString={item => (item ? item.label : '')}
        selectedItem={statusOptions.find(option => option.value === status) ?? statusOptions[0]}
        onChange={({ selectedItem }) =>
          onStatusChange((selectedItem as FilterOption<TicketStatus>)?.value ?? null)
        }
      />
      <Dropdown
        id="agent-filter-priority"
        titleText="Priority"
        label="Choose priority"
        items={priorityOptions}
        itemToString={item => (item ? item.label : '')}
        selectedItem={
          priorityOptions.find(option => option.value === priority) ?? priorityOptions[0]
        }
        onChange={({ selectedItem }) =>
          onPriorityChange((selectedItem as FilterOption<Priority>)?.value ?? null)
        }
      />
      <Dropdown
        id="agent-filter-category"
        titleText="Category"
        label="Choose category"
        items={categoryOptions}
        itemToString={item => (item ? item.label : '')}
        selectedItem={
          categoryOptions.find(option => option.value === category) ?? categoryOptions[0]
        }
        onChange={({ selectedItem }) =>
          onCategoryChange((selectedItem as FilterOption<Category>)?.value ?? null)
        }
      />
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
        title="No tickets assigned"
        description="You're all caught up. New assignments will appear here."
      />
    ) : null}

    {tickets.length > 0 ? <TicketListTable tickets={tickets} onView={onView} /> : null}

    <div className="agent-ticket-list__pagination">
      <Pagination
        page={page}
        pageSize={pageSize}
        pageSizes={[10, 20, 50]}
        totalItems={total}
        onChange={({ page: nextPage, pageSize: nextPageSize }) =>
          onPageChange(nextPage, nextPageSize)
        }
      />
    </div>
  </div>
);
