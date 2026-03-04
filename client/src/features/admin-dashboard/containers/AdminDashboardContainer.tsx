import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { InlineNotification } from '@/design-system';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { AccessDeniedState } from '@/features/employee-tickets/components';

import { AdminDashboardView } from '../components';
import { useAdminDashboardSummaryQuery } from '../hooks';
import type { DashboardTimeWindow } from '../types';

export const AdminDashboardContainer = () => {
  const navigate = useNavigate();
  const token = useAuthStore(state => state.token);

  const [timeWindow, setTimeWindow] = useState<DashboardTimeWindow>('7d');

  const summaryQuery = useAdminDashboardSummaryQuery(timeWindow);

  const summary = summaryQuery.data ?? null;
  const error = summaryQuery.error;
  const errorMessage =
    error instanceof ApiError ? error.message : error ? 'Unable to load dashboard.' : null;

  const isFirstLoad = summaryQuery.isLoading && !summary;

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view the dashboard."
        lowContrast
      />
    );
  }

  if (error instanceof ApiError && error.status === 403) {
    return (
      <AccessDeniedState
        title="Access denied"
        subtitle="You don’t have permission to view admin analytics. Contact your administrator."
        backLabel="Back"
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <AdminDashboardView
      summary={summary}
      isLoading={summaryQuery.isLoading}
      isFirstLoad={isFirstLoad}
      error={errorMessage}
      timeWindow={timeWindow}
      onTimeWindowChange={setTimeWindow}
    />
  );
};
