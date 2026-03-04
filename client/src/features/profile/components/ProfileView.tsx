import { UserAvatar } from '@carbon/icons-react';

import { Button, Dropdown, InlineLoading, InlineNotification, Tile } from '@/design-system';
import { getRoleLabel } from '@/utils/roles';

import type { RoleOption, ProfileSummary } from '../types';

import './ProfileView.scss';

export interface ProfileViewProps {
  summary: ProfileSummary;
  roleOptions: RoleOption[];
  selectedRole: RoleOption | null;
  showRoleSwitch: boolean;
  isSwitching: boolean;
  error?: string | null;
  onRoleChange: (role: RoleOption) => void;
  onLogout: () => void;
  onBack: () => void;
}

export const ProfileView = ({
  summary,
  roleOptions,
  selectedRole,
  showRoleSwitch,
  isSwitching,
  error,
  onRoleChange,
  onLogout,
  onBack,
}: ProfileViewProps) => (
  <div className="profile-view">
    <div className="profile-view__header">
      <div>
        <div className="profile-view__title-row">
          <span className="profile-view__icon">
            <UserAvatar size={32} />
          </span>
          <h1 className="profile-view__title">Profile</h1>
        </div>
        <p className="profile-view__subtitle">Review your details and manage role access.</p>
      </div>
      <Button kind="ghost" size="sm" onClick={onBack}>
        Back to workspace
      </Button>
    </div>

    {error ? (
      <InlineNotification
        kind="error"
        title="Role switch failed"
        subtitle={error}
        lowContrast
        hideCloseButton
      />
    ) : null}

    <Tile className="profile-view__card">
      <div className="profile-view__details">
        <div className="profile-view__field">
          <span className="profile-view__label">Name</span>
          <span className="profile-view__value">{summary.name}</span>
        </div>
        <div className="profile-view__field">
          <span className="profile-view__label">Email</span>
          <span className="profile-view__value">{summary.email}</span>
        </div>
        <div className="profile-view__field">
          <span className="profile-view__label">Employee ID</span>
          <span className="profile-view__value">{summary.employeeId}</span>
        </div>
        <div className="profile-view__field">
          <span className="profile-view__label">Current role</span>
          <span className="profile-view__value">{getRoleLabel(summary.activeRole)}</span>
        </div>
      </div>
    </Tile>

    {showRoleSwitch ? (
      <div className="profile-view__switch">
        <Dropdown<RoleOption>
          id="profile-role-switch"
          titleText="Switch role"
          label="Choose a role"
          items={roleOptions}
          itemToString={item => (item ? item.label : '')}
          selectedItem={selectedRole ?? undefined}
          onChange={({ selectedItem }) => {
            if (selectedItem) {
              onRoleChange(selectedItem);
            }
          }}
          disabled={isSwitching}
        />
        {isSwitching ? (
          <InlineLoading status="active" description="Switching role" />
        ) : null}
      </div>
    ) : null}

    <div className="profile-view__actions">
      <Button kind="danger" onClick={onLogout}>
        Log out
      </Button>
    </div>
  </div>
);
