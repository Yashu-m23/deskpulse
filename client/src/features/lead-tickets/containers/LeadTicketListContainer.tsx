import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { DataTableSkeleton, InlineNotification } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import type { Category, Priority, TicketStatus, TicketRead, SlaFilter } from '../types';
import { LeadTicketListView, LeadSummarySkeleton } from '../components';
import { useLeadTicketsQuery } from '../hooks';

const NOW = Date.now();

const statusValues: TicketStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_USER',
  'RESOLVED',
  'CLOSED',
];
const priorityValues: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const categoryValues: Category[] = ['HARDWARE', 'SOFTWARE', 'NETWORK', 'ACCESS'];

const isBreached = (ticket: TicketRead) => ticket.response_breached || ticket.resolution_breached;

const getDeadline = (ticket: TicketRead) =>
  ticket.first_response_at ? ticket.due_resolution_at : ticket.due_response_at;

const isDueSoon = (ticket: TicketRead, now: number) => {
  if (isBreached(ticket)) {
    return false;
  }
  const deadline = getDeadline(ticket);
  if (!deadline) {
    return false;
  }
  const deadlineMs = new Date(deadline).getTime();
  if (Number.isNaN(deadlineMs)) {
    return false;
  }
  const diffMs = deadlineMs - now;
  return diffMs >= 0 && diffMs <= 8 * 60 * 60 * 1000;
};

type AssigneeFilter = 'ALL' | 'UNASSIGNED';

type SummaryFilter = 'BREACHED' | 'DUE_SOON' | 'UNASSIGNED' | null;

export const LeadTicketListContainer = () => {
  const navigate = useNavigate();
  const token = useAuthStore(state => state.token);

  const [status, setStatus] = useState<TicketStatus | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [slaFilter, setSlaFilter] = useState<SlaFilter>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilter>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const offset = (page - 1) * pageSize;
  const { data, isLoading, error } = useLeadTicketsQuery({
    status,
    priority,
    category,
    limit: pageSize,
    offset,
  });

  const tickets = useMemo(() => data?.items ?? [], [data?.items]);
  const now = NOW;

  const summaryCounts = useMemo(() => {
    const breached = tickets.filter(ticket => isBreached(ticket)).length;
    const dueSoon = tickets.filter(ticket => isDueSoon(ticket, now)).length;
    const unassigned = tickets.filter(ticket => ticket.assigned_agent_id == null).length;
    return { breached, dueSoon, unassigned };
  }, [tickets, now]);

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      if (status && statusValues.includes(status) && ticket.status !== status) {
        return false;
      }
      if (priority && priorityValues.includes(priority) && ticket.priority !== priority) {
        return false;
      }
      if (category && categoryValues.includes(category) && ticket.category !== category) {
        return false;
      }
      if (assigneeFilter === 'UNASSIGNED' && ticket.assigned_agent_id != null) {
        return false;
      }
      if (slaFilter === 'BREACHED' && !isBreached(ticket)) {
        return false;
      }
      if (slaFilter === 'DUE_SOON' && !isDueSoon(ticket, now)) {
        return false;
      }
      return true;
    });
  }, [tickets, status, priority, category, slaFilter, assigneeFilter, now]);

  const activeSummaryFilter: SummaryFilter =
    slaFilter === 'BREACHED'
      ? 'BREACHED'
      : slaFilter === 'DUE_SOON'
        ? 'DUE_SOON'
        : assigneeFilter === 'UNASSIGNED'
          ? 'UNASSIGNED'
          : null;

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view your team tickets."
        lowContrast
      />
    );
  }

  if (isLoading) {
    return (
      <div>
        <LeadSummarySkeleton />
        <div style={{ marginTop: 'var(--spacing-06)' }}>
          <DataTableSkeleton columnCount={9} rowCount={6} />
        </div>
      </div>
    );
  }

  const errorMessage = error ? 'Unable to load team tickets right now.' : null;

  const handleSummaryFilterChange = (filter: SummaryFilter) => {
    setPage(1);
    if (filter === 'UNASSIGNED') {
      setAssigneeFilter(filter ? 'UNASSIGNED' : 'ALL');
      return;
    }
    if (filter === 'BREACHED') {
      setSlaFilter('BREACHED');
      return;
    }
    if (filter === 'DUE_SOON') {
      setSlaFilter('DUE_SOON');
      return;
    }
    setSlaFilter('ALL');
    setAssigneeFilter('ALL');
  };

  return (
    <LeadTicketListView
      tickets={filteredTickets}
      total={data?.total ?? 0}
      page={page}
      pageSize={pageSize}
      error={errorMessage}
      status={status}
      priority={priority}
      category={category}
      slaFilter={slaFilter}
      assigneeFilter={assigneeFilter}
      summaryCounts={summaryCounts}
      activeSummaryFilter={activeSummaryFilter}
      onStatusChange={value => {
        setStatus(value);
        setPage(1);
      }}
      onPriorityChange={value => {
        setPriority(value);
        setPage(1);
      }}
      onCategoryChange={value => {
        setCategory(value);
        setPage(1);
      }}
      onSlaFilterChange={value => {
        setSlaFilter(value);
        setPage(1);
      }}
      onAssigneeFilterChange={value => {
        setAssigneeFilter(value);
        setPage(1);
      }}
      onSummaryFilterChange={handleSummaryFilterChange}
      onPageChange={(nextPage, nextPageSize) => {
        setPage(nextPage);
        setPageSize(nextPageSize);
      }}
      onView={ticketId => navigate(`/lead/tickets/${ticketId}`)}
    />
  );
};
