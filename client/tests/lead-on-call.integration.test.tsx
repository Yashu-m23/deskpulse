import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';

import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { OnCallScheduleContainer } from '@/features/lead-on-call';

vi.mock('@/features/lead-on-call/api', () => ({
  listOnCallShifts: vi.fn(async () => [
    {
      id: 1,
      agent_id: 42,
      team_lead_id: 7,
      starts_at: '2026-03-03T09:00:00Z',
      ends_at: '2026-03-03T17:00:00Z',
      created_at: '2026-03-02T10:00:00Z',
    },
  ]),
  listTeamAgents: vi.fn(async () => [
    {
      id: 42,
      employee_id: 'EMP-0042',
      first_name: 'Alex',
      last_name: 'Morgan',
      email: 'alex@company.com',
      department: 'IT',
      is_active: true,
    },
  ]),
  createOnCallShift: vi.fn(),
  updateOnCallShift: vi.fn(),
}));

describe('Lead on-call integration', () => {
  it('renders on-call schedule list', async () => {
    useAuthStore.setState({
      token: 'token',
      userId: 7,
      employeeId: 'EMP-0007',
      email: 'lead@company.com',
      storedRole: 'TEAM_LEAD',
      activeRole: 'TEAM_LEAD',
      isAuthenticated: true,
    });

    renderWithProviders(<OnCallScheduleContainer />);

    expect(await screen.findByText('On-call schedule')).toBeInTheDocument();
    expect(await screen.findByText(/Alex Morgan/)).toBeInTheDocument();
  });
});
