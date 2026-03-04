import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';

import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { renderWithProviders } from '@/test-utils';
import { AdminSlaPoliciesContainer } from '@/features/admin-sla-policies';

const listSlaPoliciesMock = vi.fn();
const updateSlaPolicyMock = vi.fn();

vi.mock('@/features/admin-sla-policies/api', () => ({
  listSlaPolicies: (...args: unknown[]) => listSlaPoliciesMock(...args),
  updateSlaPolicy: (...args: unknown[]) => updateSlaPolicyMock(...args),
}));

const seedPolicies = () => [
  {
    priority: 'P1',
    response_hours: 1,
    resolution_hours: 4,
    updated_at: '2026-03-03T10:00:00Z',
  },
  {
    priority: 'P2',
    response_hours: 2,
    resolution_hours: 8,
    updated_at: '2026-03-03T10:00:00Z',
  },
];

describe('Admin SLA policies integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders list and saves edits', async () => {
    useAuthStore.setState({ token: 'token' });
    listSlaPoliciesMock.mockResolvedValue(seedPolicies());
    updateSlaPolicyMock.mockResolvedValue({
      priority: 'P1',
      response_hours: 2,
      resolution_hours: 6,
      updated_at: '2026-03-03T11:00:00Z',
    });

    renderWithProviders(<AdminSlaPoliciesContainer />);

    expect(await screen.findByText('SLA policies')).toBeInTheDocument();

    const editButtons = await screen.findAllByRole('button', { name: 'Edit' });
    fireEvent.click(editButtons[0]);

    const responseInput = screen.getByLabelText('Response hours');
    const resolutionInput = screen.getByLabelText('Resolution hours');
    fireEvent.change(responseInput, { target: { value: '2' } });
    fireEvent.change(resolutionInput, { target: { value: '6' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateSlaPolicyMock).toHaveBeenCalledWith(
        'P1',
        { response_hours: 2, resolution_hours: 6 },
        'token'
      );
    });
  });

  it('blocks save when response exceeds resolution', async () => {
    useAuthStore.setState({ token: 'token' });
    listSlaPoliciesMock.mockResolvedValue(seedPolicies());

    renderWithProviders(<AdminSlaPoliciesContainer />);

    const editButtons = await screen.findAllByRole('button', { name: 'Edit' });
    fireEvent.click(editButtons[0]);

    fireEvent.change(screen.getByLabelText('Response hours'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Resolution hours'), { target: { value: '5' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('Response hours must be less than or equal to resolution hours.')
    ).toBeInTheDocument();
  });

  it('keeps edit mode on 404 and shows row error', async () => {
    useAuthStore.setState({ token: 'token' });
    listSlaPoliciesMock.mockResolvedValue(seedPolicies());
    updateSlaPolicyMock.mockRejectedValue(new ApiError('Not found', 404));

    renderWithProviders(<AdminSlaPoliciesContainer />);

    const editButtons = await screen.findAllByRole('button', { name: 'Edit' });
    fireEvent.click(editButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('Policy not found. Refresh and try again.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('prompts to discard when switching rows', async () => {
    useAuthStore.setState({ token: 'token' });
    listSlaPoliciesMock.mockResolvedValue(seedPolicies());

    renderWithProviders(<AdminSlaPoliciesContainer />);

    const editButtons = await screen.findAllByRole('button', { name: 'Edit' });
    fireEvent.click(editButtons[0]);
    fireEvent.click(editButtons[1]);

    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
  });

  it('maps 422 field errors to row inputs', async () => {
    useAuthStore.setState({ token: 'token' });
    listSlaPoliciesMock.mockResolvedValue(seedPolicies());
    updateSlaPolicyMock.mockRejectedValue(
      new ApiError('Validation failed', 422, {
        message: 'Validation failed',
        fields: {
          response_hours: 'Must be <= resolution_hours',
        },
      })
    );

    renderWithProviders(<AdminSlaPoliciesContainer />);

    const editButtons = await screen.findAllByRole('button', { name: 'Edit' });
    fireEvent.click(editButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Must be <= resolution_hours')).toBeInTheDocument();
  });
});
