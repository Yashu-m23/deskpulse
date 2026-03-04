import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/authStore';

import type { ProfileViewProps } from '@/features/profile/components/ProfileView';
import { ProfileContainer } from '@/features/profile/containers/ProfileContainer';

const mutateMock = vi.fn();
let latestProps: ProfileViewProps | null = null;

vi.mock('@/features/profile/hooks/useRoleSwitchMutation', () => ({
  useRoleSwitchMutation: () => ({
    mutate: mutateMock,
    isPending: false,
    error: null,
  }),
}));

vi.mock('@/features/profile/components/ProfileView', () => ({
  ProfileView: (props: ProfileViewProps) => {
    latestProps = props;
    return <div data-testid="profile-view" />;
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );
};

describe('ProfileContainer', () => {
  beforeEach(() => {
    mutateMock.mockClear();
    latestProps = null;
    useAuthStore.setState({
      token: 'token',
      userId: 1,
      employeeId: 'EMP-0001',
      email: 'user@company.com',
      firstName: 'Test',
      lastName: 'User',
      allowedRoles: ['EMPLOYEE', 'SUPPORT_AGENT'],
      storedRole: 'SUPPORT_AGENT',
      activeRole: 'SUPPORT_AGENT',
      isAuthenticated: true,
    });
  });

  it('does not call switch role when selecting current role', () => {
    render(<ProfileContainer />, { wrapper });

    expect(latestProps).not.toBeNull();
    latestProps.onRoleChange({
      id: 'SUPPORT_AGENT',
      label: 'Support Agent',
      value: 'SUPPORT_AGENT',
    });

    expect(mutateMock).not.toHaveBeenCalled();
  });
});
