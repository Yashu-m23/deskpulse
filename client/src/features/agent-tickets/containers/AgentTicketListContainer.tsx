import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { DataTableSkeleton, InlineNotification } from '@/design-system';
import type { Category, Priority, TicketStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

import { AgentTicketListView } from '../components';
import { useAgentTicketsQuery } from '../hooks';

const statusValues: TicketStatus[] = ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_USER', 'RESOLVED'];
const priorityValues: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const categoryValues: Category[] = ['HARDWARE', 'SOFTWARE', 'NETWORK', 'ACCESS'];

const parseParam = <T extends string>(value: string | null, allowed: T[]): T | null => {
  if (!value) {
    return null;
  }
  return allowed.includes(value as T) ? (value as T) : null;
};

export const AgentTicketListContainer = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const token = useAuthStore(state => state.token);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const status = parseParam(searchParams.get('status'), statusValues);
  const priority = parseParam(searchParams.get('priority'), priorityValues);
  const category = parseParam(searchParams.get('category'), categoryValues);

  const offset = (page - 1) * pageSize;
  const { data, isLoading, error } = useAgentTicketsQuery({
    status,
    priority,
    category,
    limit: pageSize,
    offset,
  });

  const errorMessage = useMemo(() => {
    if (!error) {
      return null;
    }
    return 'Unable to load assigned tickets right now.';
  }, [error]);

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view your queue."
        lowContrast
      />
    );
  }

  if (isLoading) {
    return <DataTableSkeleton columnCount={8} rowCount={6} />;
  }

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  return (
    <AgentTicketListView
      tickets={data?.items ?? []}
      total={data?.total ?? 0}
      page={page}
      pageSize={pageSize}
      error={errorMessage}
      status={status}
      priority={priority}
      category={category}
      onStatusChange={value => updateParam('status', value)}
      onPriorityChange={value => updateParam('priority', value)}
      onCategoryChange={value => updateParam('category', value)}
      onPageChange={(nextPage, nextPageSize) => {
        setPage(nextPage);
        setPageSize(nextPageSize);
      }}
      onView={ticketId => navigate(`/agent/tickets/${ticketId}`)}
    />
  );
};
