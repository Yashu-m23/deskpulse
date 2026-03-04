import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { DataTableSkeleton, InlineNotification } from '@/design-system';
import type { Category, Priority, TicketStatus } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

import { TicketListView } from '../components';
import { useTicketsQuery } from '../hooks';

const statusValues: TicketStatus[] = [
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_USER',
  'RESOLVED',
];
const priorityValues: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const categoryValues: Category[] = ['HARDWARE', 'SOFTWARE', 'NETWORK', 'ACCESS'];
const pageSizes = [10, 20, 50];

const parseParam = <T extends string>(value: string | null, allowed: T[]): T | null => {
  if (!value) {
    return null;
  }
  return allowed.includes(value as T) ? (value as T) : null;
};

const parseNumberParam = (value: string | null, fallback: number, allowed?: number[]) => {
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  if (allowed && !allowed.includes(parsed)) {
    return fallback;
  }
  return parsed;
};

export const TicketListContainer = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requesterId = useAuthStore(state => state.userId);
  const token = useAuthStore(state => state.token);
  const status = parseParam(searchParams.get('status'), statusValues);
  const priority = parseParam(searchParams.get('priority'), priorityValues);
  const category = parseParam(searchParams.get('category'), categoryValues);
  const page = parseNumberParam(searchParams.get('page'), 1);
  const pageSize = parseNumberParam(searchParams.get('pageSize'), 20, pageSizes);
  const offset = (page - 1) * pageSize;
  const { data, isLoading, error } = useTicketsQuery({
    requesterId,
    status: status ?? undefined,
    priority: priority ?? undefined,
    category: category ?? undefined,
    limit: pageSize,
    offset,
  });

  const errorMessage = useMemo(() => {
    if (!error) {
      return null;
    }
    return 'Unable to load tickets right now.';
  }, [error]);

  if (!requesterId) {
    if (token) {
      return <DataTableSkeleton columnCount={8} rowCount={6} />;
    }
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view your tickets."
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
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  return (
    <TicketListView
      tickets={data?.items ?? []}
      total={data?.total ?? 0}
      page={page}
      pageSize={pageSize}
      error={errorMessage}
      status={status}
      priority={priority}
      category={category}
      onCreate={() => navigate('/employee/tickets/new')}
      onStatusChange={value => updateParam('status', value)}
      onPriorityChange={value => updateParam('priority', value)}
      onCategoryChange={value => updateParam('category', value)}
      onPageChange={(nextPage, nextPageSize) => {
        const next = new URLSearchParams(searchParams);
        next.set('page', String(nextPage));
        if (nextPageSize !== pageSize) {
          next.set('page', '1');
        }
        next.set('pageSize', String(nextPageSize));
        setSearchParams(next, { replace: true });
      }}
      onView={ticketId => navigate(`/employee/tickets/${ticketId}`)}
    />
  );
};
