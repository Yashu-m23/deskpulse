import { describe, expect, it, vi } from 'vitest';

import { getAdminDashboardSummary } from '@/api/adminDashboard';

const getJsonMock = vi.fn();

vi.mock('@/api/http', () => ({
  getJson: (...args: unknown[]) => getJsonMock(...args),
}));

describe('admin dashboard api', () => {
  it('fetches summary with time_window', async () => {
    getJsonMock.mockResolvedValue({});

    await getAdminDashboardSummary({ timeWindow: '7d' }, 'token');

    expect(getJsonMock).toHaveBeenCalledWith(
      '/admin/dashboard/summary?time_window=7d',
      'token'
    );
  });
});
