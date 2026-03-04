import { DataTable } from '@/design-system';
import type { AssetRead } from '../types';
import { AssetStatusTag } from './AssetStatusTag';
import { formatDateTime } from './formatters';

import './AssetTable.scss';

interface AssetTableProps {
  assets: AssetRead[];
  onView: (assetId: number) => void;
}

const columns = [
  { key: 'asset_tag', header: 'Asset Tag' },
  { key: 'type', header: 'Type' },
  { key: 'brand', header: 'Brand' },
  { key: 'model', header: 'Model' },
  { key: 'current_owner', header: 'Current Owner' },
  { key: 'status', header: 'Status' },
  { key: 'updated_at', header: 'Updated At' },
];

export const AssetTable = ({ assets, onView }: AssetTableProps) => {
  const rows = assets.map(asset => ({
    id: String(asset.id),
    asset_tag: asset.asset_tag,
    type: asset.type,
    brand: asset.brand,
    model: asset.model,
    current_owner: asset.current_owner
      ? `${asset.current_owner.first_name} ${asset.current_owner.last_name}`
      : 'Unassigned',
    status: asset.status,
    updated_at: asset.updated_at,
  }));

  return (
    <div className="asset-table">
      <DataTable
        title="Assets"
        description="Track hardware inventory and assignments."
        columns={columns}
        rows={rows}
        onRowClick={row => onView(Number(row.id))}
        renderCell={(row, column) => {
          if (column.key === 'status') {
            return <AssetStatusTag status={row.status as AssetRead['status']} />;
          }
          if (column.key === 'updated_at') {
            return formatDateTime(row.updated_at as string);
          }
          return row[column.key] as string;
        }}
      />
    </div>
  );
};
