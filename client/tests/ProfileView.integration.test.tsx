import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { ProfileView } from '@/features/profile/components/ProfileView';

const baseSummary = {
  name: 'Avery Agent',
  email: 'agent@company.com',
  employeeId: 'EMP-0022',
  activeRole: 'SUPPORT_AGENT' as const,
  allowedRoles: ['EMPLOYEE', 'SUPPORT_AGENT'] as const,
};

const roleOptions = [
  { id: 'EMPLOYEE', label: 'Employee', value: 'EMPLOYEE' as const },
  { id: 'SUPPORT_AGENT', label: 'Support Agent', value: 'SUPPORT_AGENT' as const },
];

describe('ProfileView', () => {
  it('renders profile details and role switch', () => {
    render(
      <ProfileView
        summary={baseSummary}
        roleOptions={roleOptions}
        selectedRole={roleOptions[1]}
        showRoleSwitch
        isSwitching={false}
        onRoleChange={() => {}}
        onLogout={() => {}}
        onBack={() => {}}
      />
    );

    expect(screen.getByText('Profile')).toBeInTheDocument();
    expect(screen.getByText('Avery Agent')).toBeInTheDocument();
    expect(screen.getByText('agent@company.com')).toBeInTheDocument();
    expect(screen.getByText('EMP-0022')).toBeInTheDocument();
    expect(screen.getByText('Current role')).toBeInTheDocument();
    expect(screen.getAllByText('Support Agent')).toHaveLength(2);
    expect(screen.getByText('Switch role')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Log out/i })).toBeInTheDocument();
  });

  it('hides role switch when only one role allowed', () => {
    render(
      <ProfileView
        summary={{
          ...baseSummary,
          allowedRoles: ['EMPLOYEE'] as const,
          activeRole: 'EMPLOYEE' as const,
        }}
        roleOptions={[{ id: 'EMPLOYEE', label: 'Employee', value: 'EMPLOYEE' as const }]}
        selectedRole={{ id: 'EMPLOYEE', label: 'Employee', value: 'EMPLOYEE' as const }}
        showRoleSwitch={false}
        isSwitching={false}
        onRoleChange={() => {}}
        onLogout={() => {}}
        onBack={() => {}}
      />
    );

    expect(screen.queryByText('Switch role')).not.toBeInTheDocument();
  });

  it('shows error notification when switching fails', () => {
    render(
      <ProfileView
        summary={baseSummary}
        roleOptions={roleOptions}
        selectedRole={roleOptions[1]}
        showRoleSwitch
        isSwitching={false}
        error="403 Role not permitted"
        onRoleChange={() => {}}
        onLogout={() => {}}
        onBack={() => {}}
      />
    );

    expect(screen.getByText('Role switch failed')).toBeInTheDocument();
    expect(screen.getByText('403 Role not permitted')).toBeInTheDocument();
  });
});
