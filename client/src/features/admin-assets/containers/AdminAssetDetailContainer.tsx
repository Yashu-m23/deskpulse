import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Button, InlineLoading, InlineNotification } from '@/design-system';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { AccessDeniedState, EmptyState } from '@/features/employee-tickets/components';

import {
  AdminAssetDetailView,
  AssetAssignModal,
  AssetReturnModal,
  AssetRetireConfirmModal,
} from '../components';
import {
  useAssetAssignmentsQuery,
  useAssetDetailQuery,
  useAssignAssetMutation,
  useReturnAssetMutation,
  useUpdateAssetMutation,
  useUserLookupQuery,
  useDebouncedValue,
} from '../hooks';
import type { AssetAssignmentWithUserRead, AssetRead, UserRead } from '../types';

export const AdminAssetDetailContainer = () => {
  const navigate = useNavigate();
  const { assetId } = useParams();
  const token = useAuthStore(state => state.token);
  const id = assetId ? Number(assetId) : null;

  const assetQuery = useAssetDetailQuery(id ?? undefined);
  const assignmentsQuery = useAssetAssignmentsQuery(id ?? undefined);
  const updateMutation = useUpdateAssetMutation(id ?? undefined);
  const assignMutation = useAssignAssetMutation(id ?? undefined);
  const returnMutation = useReturnAssetMutation(id ?? undefined);

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [isRetireOpen, setIsRetireOpen] = useState(false);
  const [ownerQuery, setOwnerQuery] = useState('');
  const [selectedOwner, setSelectedOwner] = useState<UserRead | null>(null);

  const formatUserLabel = (user: UserRead) =>
    `${user.first_name} ${user.last_name} (${user.employee_id})`;

  const debouncedOwnerQuery = useDebouncedValue(ownerQuery, 300);
  const ownerLookup = useUserLookupQuery(debouncedOwnerQuery);

  const asset = assetQuery.data;

  const ownerOptions = useMemo(() => ownerLookup.data ?? [], [ownerLookup.data]);
  const currentOwner = asset?.current_owner ?? null;
  const isSameOwner = Boolean(currentOwner && selectedOwner && currentOwner.id === selectedOwner.id);

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view assets."
        lowContrast
      />
    );
  }

  if (assetQuery.error instanceof ApiError && assetQuery.error.status === 403) {
    return (
      <AccessDeniedState
        title="Access denied"
        subtitle="You do not have access to asset inventory."
        backLabel="Back to assets"
        onBack={() => navigate('/admin/assets')}
      />
    );
  }

  if (assetQuery.error instanceof ApiError && assetQuery.error.status === 404) {
    return (
      <EmptyState
        title="Asset not found"
        description="The asset you requested does not exist."
        action={
          <Button kind="ghost" size="sm" onClick={() => navigate('/admin/assets')}>
            Back to assets
          </Button>
        }
      />
    );
  }

  if (assetQuery.error) {
    return (
      <InlineNotification
        kind="error"
        title="Unable to load asset"
        subtitle={
          assetQuery.error instanceof ApiError
            ? assetQuery.error.message
            : 'Please try again later.'
        }
        lowContrast
      />
    );
  }

  if (assetQuery.isLoading || !asset) {
    return <InlineLoading description="Loading asset details" />;
  }

  const canRetire = asset.status !== 'ASSIGNED';

  return (
    <>
      <AdminAssetDetailContent
        key={asset.id}
        asset={asset}
        assignments={assignmentsQuery.data?.items ?? []}
        isAssignmentsLoading={assignmentsQuery.isLoading}
        assignmentsError={
          assignmentsQuery.error instanceof ApiError ? assignmentsQuery.error.message : undefined
        }
        isSaving={updateMutation.isPending}
        editError={
          updateMutation.error instanceof ApiError ? updateMutation.error.message : undefined
        }
        canRetire={canRetire}
        onAssign={() => {
          setSelectedOwner(null);
          setOwnerQuery('');
          setIsAssignOpen(true);
        }}
        onReturn={() => setIsReturnOpen(true)}
        onBack={() => navigate('/admin/assets')}
        onSave={values => {
          updateMutation.mutate({
            type: values.type,
            brand: values.brand.trim(),
            model: values.model.trim(),
            serial_number: values.serialNumber.trim(),
          });
        }}
        onRetire={() => setIsRetireOpen(true)}
      />

      <AssetAssignModal
        open={isAssignOpen}
        isSubmitting={assignMutation.isPending}
        error={assignMutation.error instanceof ApiError ? assignMutation.error.message : undefined}
        ownerQuery={ownerQuery}
        ownerOptions={ownerOptions}
        selectedOwner={selectedOwner}
        currentOwner={currentOwner}
        isOwnerLoading={ownerLookup.isLoading}
        onOwnerQueryChange={value => {
          setOwnerQuery(value);
          if (selectedOwner && value === formatUserLabel(selectedOwner)) {
            return;
          }
          setSelectedOwner(null);
        }}
        onOwnerSelect={user => {
          setSelectedOwner(user);
          setOwnerQuery(user ? formatUserLabel(user) : '');
        }}
        onClose={() => setIsAssignOpen(false)}
        onAssign={() => {
          if (!selectedOwner || isSameOwner) {
            return;
          }
          assignMutation.mutate(
            { assigned_to: selectedOwner.id },
            {
              onSuccess: () => {
                setIsAssignOpen(false);
              },
            }
          );
        }}
      />

      <AssetReturnModal
        open={isReturnOpen}
        isSubmitting={returnMutation.isPending}
        error={returnMutation.error instanceof ApiError ? returnMutation.error.message : undefined}
        onClose={() => setIsReturnOpen(false)}
        onReturn={() => {
          returnMutation.mutate(undefined, {
            onSuccess: () => {
              setIsReturnOpen(false);
            },
          });
        }}
      />

      <AssetRetireConfirmModal
        open={isRetireOpen}
        isSubmitting={updateMutation.isPending}
        error={updateMutation.error instanceof ApiError ? updateMutation.error.message : undefined}
        onClose={() => setIsRetireOpen(false)}
        onConfirm={() => {
          updateMutation.mutate(
            { status: 'RETIRED' },
            {
              onSuccess: () => {
                setIsRetireOpen(false);
              },
            }
          );
        }}
      />
    </>
  );
};

interface AdminAssetDetailContentProps {
  asset: AssetRead;
  assignments: AssetAssignmentWithUserRead[];
  isAssignmentsLoading: boolean;
  assignmentsError?: string | null;
  isSaving: boolean;
  editError?: string | null;
  canRetire: boolean;
  onAssign: () => void;
  onReturn: () => void;
  onBack: () => void;
  onSave: (values: {
    type: AssetRead['type'];
    brand: string;
    model: string;
    serialNumber: string;
  }) => void;
  onRetire: () => void;
}

const AdminAssetDetailContent = ({
  asset,
  assignments,
  isAssignmentsLoading,
  assignmentsError,
  isSaving,
  editError,
  canRetire,
  onAssign,
  onReturn,
  onBack,
  onSave,
  onRetire,
}: AdminAssetDetailContentProps) => {
  const [editValues, setEditValues] = useState({
    type: asset.type,
    brand: asset.brand,
    model: asset.model,
    serialNumber: asset.serial_number,
  });

  return (
    <AdminAssetDetailView
      asset={asset}
      assignments={assignments}
      isAssignmentsLoading={isAssignmentsLoading}
      assignmentsError={assignmentsError}
      onAssign={onAssign}
      onReturn={onReturn}
      onBack={onBack}
      editValues={editValues}
      editError={editError}
      isSaving={isSaving}
      canRetire={canRetire}
      onEditChange={(field, value) =>
        setEditValues(prev => ({ ...prev, [field]: value }))
      }
      onSave={() => onSave(editValues)}
      onRetire={onRetire}
    />
  );
};
