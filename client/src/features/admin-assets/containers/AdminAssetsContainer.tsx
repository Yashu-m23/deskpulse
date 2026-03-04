import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { InlineNotification } from '@/design-system';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';

import type { AssetStatus, AssetType } from '@/api/types';
import { AccessDeniedState } from '@/features/employee-tickets/components';

import { AdminAssetsListView, AssetCreateModal } from '../components';
import {
  useAdminAssetsQuery,
  useCreateAssetMutation,
  useDebouncedValue,
  useUserLookupQuery,
} from '../hooks';
import type { UserRead } from '../types';

export const AdminAssetsContainer = () => {
  const navigate = useNavigate();
  const token = useAuthStore(state => state.token);

  const [status, setStatus] = useState<AssetStatus | null>(null);
  const [type, setType] = useState<AssetType | null>(null);
  const [search, setSearch] = useState('');
  const [ownerQuery, setOwnerQuery] = useState('');
  const [selectedOwner, setSelectedOwner] = useState<UserRead | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const formatUserLabel = (user: UserRead) =>
    `${user.first_name} ${user.last_name} (${user.employee_id})`;

  const debouncedOwnerQuery = useDebouncedValue(ownerQuery, 300);
  const ownerLookup = useUserLookupQuery(debouncedOwnerQuery);

  const offset = (page - 1) * pageSize;
  const assetsQuery = useAdminAssetsQuery({
    status,
    type,
    search,
    assignedTo: selectedOwner?.id ?? null,
    limit: pageSize,
    offset,
  });
  const createMutation = useCreateAssetMutation();

  const assets = assetsQuery.data?.items ?? [];
  const total = assetsQuery.data?.total ?? 0;
  const error = assetsQuery.error;
  const errorMessage =
    error instanceof ApiError ? error.message : error ? 'Unable to load assets.' : null;

  const ownerOptions = useMemo(() => ownerLookup.data ?? [], [ownerLookup.data]);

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

  if (error instanceof ApiError && error.status === 403) {
    return (
      <AccessDeniedState
        title="Access denied"
        subtitle="You do not have access to asset inventory."
        backLabel="Back"
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <>
      <AdminAssetsListView
        assets={assets}
        total={total}
        error={errorMessage}
        isLoading={assetsQuery.isLoading}
        status={status}
        type={type}
        search={search}
        selectedOwner={selectedOwner}
        ownerOptions={ownerOptions}
        isOwnerLoading={ownerLookup.isLoading}
        page={page}
        pageSize={pageSize}
        onStatusChange={value => {
          setStatus(value);
          setPage(1);
        }}
        onTypeChange={value => {
          setType(value);
          setPage(1);
        }}
        onSearchChange={value => {
          setSearch(value);
          setPage(1);
        }}
        onOwnerQueryChange={value => {
          setOwnerQuery(value);
          if (!value.trim()) {
            setSelectedOwner(null);
          }
          if (selectedOwner && value === formatUserLabel(selectedOwner)) {
            return;
          }
          setSelectedOwner(null);
          setPage(1);
        }}
        onOwnerSelect={user => {
          setSelectedOwner(user);
          setOwnerQuery(user ? formatUserLabel(user) : '');
          setPage(1);
        }}
        onCreate={() => setIsCreateOpen(true)}
        onPageChange={(nextPage, nextPageSize) => {
          setPage(nextPage);
          setPageSize(nextPageSize);
        }}
        onView={assetId => navigate(`/admin/assets/${assetId}`)}
      />

      <AssetCreateModal
        open={isCreateOpen}
        isSubmitting={createMutation.isPending}
        error={
          createMutation.error instanceof ApiError ? createMutation.error.message : undefined
        }
        onClose={() => setIsCreateOpen(false)}
        onSubmit={payload => {
          createMutation.mutate(payload, {
            onSuccess: () => {
              setIsCreateOpen(false);
            },
          });
        }}
      />
    </>
  );
};
