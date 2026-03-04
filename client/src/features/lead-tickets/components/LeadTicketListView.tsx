import { Dropdown, InlineNotification, Pagination } from '@/design-system';
import type { Category, Priority, TicketStatus, TicketRead, SlaFilter } from '../types';
import { EmptyState } from '@/features/employee-tickets/components';

import { LeadSummaryCards } from './LeadSummaryCards';
import { LeadTicketListTable } from './LeadTicketListTable';

import './LeadTicketListView.scss';

interface FilterOption<T> {
  label: string;
  value: T | null;
}

interface SummaryCounts {
  breached: number;
  dueSoon: number;
  unassigned: number;
}

type SummaryFilter = 'BREACHED' | 'DUE_SOON' | 'UNASSIGNED' | null;

type AssigneeFilter = 'ALL' | 'UNASSIGNED';

interface LeadTicketListViewProps {
  tickets: TicketRead[];
  total: number;
  page: number;
  pageSize: number;
  error?: string | null;
  status: TicketStatus | null;
  priority: Priority | null;
  category: Category | null;
  slaFilter: SlaFilter;
  assigneeFilter: AssigneeFilter;
  summaryCounts: SummaryCounts;
  activeSummaryFilter: SummaryFilter;
  onStatusChange: (value: TicketStatus | null) => void;
  onPriorityChange: (value: Priority | null) => void;
  onCategoryChange: (value: Category | null) => void;
  onSlaFilterChange: (value: SlaFilter) => void;
  onAssigneeFilterChange: (value: AssigneeFilter) => void;
  onSummaryFilterChange: (filter: SummaryFilter) => void;
  onPageChange: (page: number, pageSize: number) => void;
  onView: (ticketId: number) => void;
}

const statusOptions: FilterOption<TicketStatus>[] = [
  { label: 'All statuses', value: null },
  { label: 'Open', value: 'OPEN' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'In progress', value: 'IN_PROGRESS' },
  { label: 'Awaiting user', value: 'AWAITING_USER' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'Closed', value: 'CLOSED' },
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

const slaOptions: FilterOption<SlaFilter>[] = [
  { label: 'All SLA', value: 'ALL' },
  { label: 'Breached', value: 'BREACHED' },
  { label: 'Due soon', value: 'DUE_SOON' },
];

const assigneeOptions: FilterOption<AssigneeFilter>[] = [
  { label: 'All assignees', value: 'ALL' },
  { label: 'Unassigned', value: 'UNASSIGNED' },
];

export const LeadTicketListView = ({
  tickets,
  total,
  page,
  pageSize,
  error,
  status,
  priority,
  category,
  slaFilter,
  assigneeFilter,
  summaryCounts,
  activeSummaryFilter,
  onStatusChange,
  onPriorityChange,
  onCategoryChange,
  onSlaFilterChange,
  onAssigneeFilterChange,
  onSummaryFilterChange,
  onPageChange,
  onView,
}: LeadTicketListViewProps) => (
  <div className="lead-ticket-list">
    <div className="lead-ticket-list__header">
      <div>
        <p className="lead-ticket-list__eyebrow">Team Lead</p>
        <h1>Team tickets</h1>
        <p className="lead-ticket-list__subtitle">Monitor SLA health and assignment coverage.</p>
      </div>
    </div>

    <LeadSummaryCards
      counts={summaryCounts}
      activeFilter={activeSummaryFilter}
      onFilterChange={onSummaryFilterChange}
    />

    <div className="lead-ticket-list__filters">
      <Dropdown
        id="lead-filter-status"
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
        id="lead-filter-priority"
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
        id="lead-filter-category"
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
      <Dropdown
        id="lead-filter-sla"
        titleText="SLA"
        label="Choose SLA"
        items={slaOptions}
        itemToString={item => (item ? item.label : '')}
        selectedItem={slaOptions.find(option => option.value === slaFilter) ?? slaOptions[0]}
        onChange={({ selectedItem }) =>
          onSlaFilterChange((selectedItem as FilterOption<SlaFilter>)?.value ?? 'ALL')
        }
      />
      <Dropdown
        id="lead-filter-assignee"
        titleText="Assignee"
        label="Choose assignee"
        items={assigneeOptions}
        itemToString={item => (item ? item.label : '')}
        selectedItem={
          assigneeOptions.find(option => option.value === assigneeFilter) ?? assigneeOptions[0]
        }
        onChange={({ selectedItem }) =>
          onAssigneeFilterChange((selectedItem as FilterOption<AssigneeFilter>)?.value ?? 'ALL')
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
      <EmptyState title="No team tickets" description="No tickets match the current filters." />
    ) : null}

    {tickets.length > 0 ? <LeadTicketListTable tickets={tickets} onView={onView} /> : null}

    <div className="lead-ticket-list__pagination">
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
