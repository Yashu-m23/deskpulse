import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { DataTableSkeleton, InlineNotification } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import { TicketListView } from '../components';
import { useTicketsQuery } from '../hooks';

export const TicketListContainer = () => {
  const navigate = useNavigate();
  const requesterId = useAuthStore(state => state.userId);
  const token = useAuthStore(state => state.token);
  const { data, isLoading, error } = useTicketsQuery({ requesterId });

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

  return (
    <TicketListView
      tickets={data?.items ?? []}
      error={errorMessage}
      onCreate={() => navigate('/employee/tickets/new')}
      onView={ticketId => navigate(`/employee/tickets/${ticketId}`)}
    />
  );
};
