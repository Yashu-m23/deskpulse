import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';

import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { AdminDashboardContainer } from '@/features/admin-dashboard';

const getSummaryMock = vi.fn();

vi.mock('@/features/admin-dashboard/api', () => ({
  getAdminDashboardSummary: (...args: unknown[]) => getSummaryMock(...args),
}));

const seedSummary = (timeWindow: '7d' | '30d') => ({
  time_window: timeWindow,
  timezone: 'Asia/Kolkata',
  generated_at: '2026-03-04T10:12:00Z',
  range: {
    start: '2026-02-26T00:00:00+05:30',
    end: '2026-03-05T00:00:00+05:30',
  },
  tickets: {
    created_in_window: {
      total: 12,
      by_priority: { P1: 2, P2: 4, P3: 4, P4: 2 },
      by_category: { HARDWARE: 4, SOFTWARE: 4, NETWORK: 2, ACCESS_REQUEST: 2 },
    },
    open_now: {
      total: 5,
      by_status: {
        OPEN: 1,
        ASSIGNED: 1,
        IN_PROGRESS: 2,
        AWAITING_USER: 1,
        RESOLVED: 0,
      },
      by_priority: { P1: 1, P2: 1, P3: 2, P4: 1 },
    },
  },
  sla: { breached_open_now: { response: 1, resolution: 2 } },
  assets: { total: 10, assigned: 6 },
  kb: { total: 8, published: 5 },
  satisfaction: { avg_rating: 4.2, responses: 12 },
});

describe('AdminDashboard integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ token: 'token' });
    if (!Element.prototype.scrollIntoView) {
      Element.prototype.scrollIntoView = vi.fn();
    }
  });

  it('renders KPI tiles and tables', async () => {
    getSummaryMock.mockResolvedValue(seedSummary('7d'));

    renderWithProviders(<AdminDashboardContainer />);

    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect(await screen.findByText('Tickets created')).toBeInTheDocument();
    expect(await screen.findByText('Open tickets')).toBeInTheDocument();
    expect(await screen.findByText('P1 tickets open')).toBeInTheDocument();
    expect(await screen.findByText('Tickets created (Last 7 days)')).toBeInTheDocument();
    expect(await screen.findByText('Current backlog')).toBeInTheDocument();
    const priorityTables = await screen.findAllByText('By priority');
    expect(priorityTables).toHaveLength(2);
    expect(await screen.findByText('By status')).toBeInTheDocument();
    expect(await screen.findByText('Response: 1')).toBeInTheDocument();
    expect(await screen.findByText('Resolution: 2')).toBeInTheDocument();
    const breachedTile = await screen.findByText('Breached SLAs');
    const breachedTileContainer = breachedTile.closest('.admin-dashboard__tile');
    expect(breachedTileContainer).not.toBeNull();
    if (breachedTileContainer) {
      expect(breachedTileContainer).toHaveClass('admin-dashboard__tile--breached');
    }
  });

  it('changes time window via dropdown', async () => {
    getSummaryMock.mockResolvedValue(seedSummary('7d'));

    renderWithProviders(<AdminDashboardContainer />);

    expect(await screen.findByText('Last 7 days')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('combobox', { name: 'Last 7 days' }));
    fireEvent.click(await screen.findByText('Last 30 days'));

    expect(getSummaryMock).toHaveBeenCalledWith({ timeWindow: '30d' }, 'token');
  });

  it('shows access denied on 403', async () => {
    getSummaryMock.mockRejectedValue(new ApiError('Forbidden', 403));

    renderWithProviders(<AdminDashboardContainer />);

    expect(await screen.findByText('Access denied')).toBeInTheDocument();
  });
});
