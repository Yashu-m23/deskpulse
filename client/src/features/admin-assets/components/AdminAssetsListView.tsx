import { DataTableSkeleton, InlineNotification, Pagination } from '@/design-system';
import { EmptyState } from '@/features/employee-tickets/components';
import type { AssetRead, UserRead } from '../types';
import type { AssetStatus, AssetType } from '@/api/types';

import { AssetFiltersBar } from './AssetFiltersBar';
import { AssetTable } from './AssetTable';

import './AdminAssetsListView.scss';

interface AdminAssetsListViewProps {
  assets: AssetRead[];
  total: number;
  error?: string | null;
  isLoading: boolean;
  status: AssetStatus | null;
  type: AssetType | null;
  search: string;
  selectedOwner: UserRead | null;
  ownerOptions: UserRead[];
  isOwnerLoading: boolean;
  page: number;
  pageSize: number;
  onStatusChange: (value: AssetStatus | null) => void;
  onTypeChange: (value: AssetType | null) => void;
  onSearchChange: (value: string) => void;
  onOwnerQueryChange: (value: string) => void;
  onOwnerSelect: (user: UserRead | null) => void;
  onCreate: () => void;
  onPageChange: (page: number, pageSize: number) => void;
  onView: (assetId: number) => void;
}

export const AdminAssetsListView = ({
  assets,
  total,
  error,
  isLoading,
  status,
  type,
  search,
  selectedOwner,
  ownerOptions,
  isOwnerLoading,
  page,
  pageSize,
  onStatusChange,
  onTypeChange,
  onSearchChange,
  onOwnerQueryChange,
  onOwnerSelect,
  onCreate,
  onPageChange,
  onView,
}: AdminAssetsListViewProps) => (
  <div className="admin-assets-list">
    <div className="admin-assets-list__header">
      <div>
        <p className="admin-assets-list__eyebrow">IT Admin</p>
        <h1>Assets</h1>
        <p className="admin-assets-list__subtitle">Manage inventory, assignments, and lifecycle.</p>
      </div>
    </div>

    <AssetFiltersBar
      status={status}
      type={type}
      search={search}
      selectedOwner={selectedOwner}
      ownerOptions={ownerOptions}
      isOwnerLoading={isOwnerLoading}
      onStatusChange={onStatusChange}
      onTypeChange={onTypeChange}
      onSearchChange={onSearchChange}
      onOwnerQueryChange={onOwnerQueryChange}
      onOwnerSelect={onOwnerSelect}
      onCreate={onCreate}
    />

    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to load assets"
        subtitle={error}
        lowContrast
      />
    ) : null}

    {!error && !isLoading && assets.length === 0 ? (
      <EmptyState
        title="No assets found"
        description="Try adjusting filters or create a new asset."
      />
    ) : null}

    {isLoading ? <DataTableSkeleton columnCount={7} rowCount={6} /> : null}

    {!isLoading && assets.length > 0 ? <AssetTable assets={assets} onView={onView} /> : null}

    <div className="admin-assets-list__pagination">
      <Pagination
        page={page}
        pageSize={pageSize}
        pageSizes={[10, 20, 50]}
        totalItems={total}
        onChange={({ page: nextPage, pageSize: nextPageSize }) =>
          onPageChange(nextPage, nextPageSize)
        }
      />
    </div>
  </div>
);
