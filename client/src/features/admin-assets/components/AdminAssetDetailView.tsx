import { Button, InlineLoading, InlineNotification } from '@/design-system';
import type { AssetRead, AssetAssignmentWithUserRead } from '../types';
import { AssetStatusTag } from './AssetStatusTag';
import { AssetEditForm } from './AssetEditForm';
import { AssetAssignmentHistoryTable } from './AssetAssignmentHistoryTable';
import { formatDateTime } from './formatters';

import './AdminAssetDetailView.scss';

interface AdminAssetDetailViewProps {
  asset: AssetRead;
  assignments: AssetAssignmentWithUserRead[];
  isAssignmentsLoading: boolean;
  assignmentsError?: string | null;
  onAssign: () => void;
  onReturn: () => void;
  onBack: () => void;
  editValues: {
    type: AssetRead['type'];
    brand: string;
    model: string;
    serialNumber: string;
  };
  editError?: string | null;
  isSaving: boolean;
  canRetire: boolean;
  onEditChange: (field: 'type' | 'brand' | 'model' | 'serialNumber', value: string) => void;
  onSave: () => void;
  onRetire: () => void;
}

export const AdminAssetDetailView = ({
  asset,
  assignments,
  isAssignmentsLoading,
  assignmentsError,
  onAssign,
  onReturn,
  onBack,
  editValues,
  editError,
  isSaving,
  canRetire,
  onEditChange,
  onSave,
  onRetire,
}: AdminAssetDetailViewProps) => (
  <div className="admin-asset-detail">
    <div className="admin-asset-detail__header">
      <div>
        <p className="admin-asset-detail__eyebrow">IT Admin</p>
        <h1>{asset.asset_tag}</h1>
        <p className="admin-asset-detail__subtitle">
          {asset.brand} {asset.model} · {asset.serial_number}
        </p>
      </div>
      <div className="admin-asset-detail__actions">
        <Button kind="ghost" onClick={onBack} size="sm">
          Back to assets
        </Button>
        {asset.status === 'AVAILABLE' ? (
          <Button kind="primary" onClick={onAssign}>
            Assign asset
          </Button>
        ) : null}
        {asset.status === 'ASSIGNED' ? (
          <Button kind="secondary" onClick={onReturn}>
            Return asset
          </Button>
        ) : null}
      </div>
    </div>

    <div className="admin-asset-detail__meta">
      <div className="admin-asset-detail__meta-item">
        <span>Status</span>
        <AssetStatusTag status={asset.status} />
      </div>
      <div className="admin-asset-detail__meta-item">
        <span>Current owner</span>
        <strong>
          {asset.current_owner
            ? `${asset.current_owner.first_name} ${asset.current_owner.last_name}`
            : 'Unassigned'}
        </strong>
      </div>
      <div className="admin-asset-detail__meta-item">
        <span>Updated at</span>
        <strong>{formatDateTime(asset.updated_at)}</strong>
      </div>
    </div>

    <div className="admin-asset-detail__content">
      <div className="admin-asset-detail__section">
        <h2>Edit details</h2>
        <AssetEditForm
          type={editValues.type}
          brand={editValues.brand}
          model={editValues.model}
          serialNumber={editValues.serialNumber}
          status={asset.status}
          isSubmitting={isSaving}
          error={editError}
          canRetire={canRetire}
          onChange={(field, value) => onEditChange(field, String(value))}
          onSave={onSave}
          onRetire={onRetire}
        />
      </div>

      <div className="admin-asset-detail__section">
        <h2>Assignment history</h2>
        {assignmentsError ? (
          <InlineNotification
            kind="error"
            title="Unable to load history"
            subtitle={assignmentsError}
            lowContrast
          />
        ) : null}
        {isAssignmentsLoading ? (
          <InlineLoading description="Loading assignment history" />
        ) : (
          <AssetAssignmentHistoryTable assignments={assignments} />
        )}
      </div>
    </div>
  </div>
);
