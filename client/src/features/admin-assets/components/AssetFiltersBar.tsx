import { Button, ComboBox, Dropdown, InlineLoading, Search } from '@/design-system';
import type { AssetStatus, AssetType } from '@/api/types';
import type { UserRead } from '../types';

import './AssetFiltersBar.scss';

interface FilterOption<T> {
  label: string;
  value: T | null;
}

interface AssetFiltersBarProps {
  status: AssetStatus | null;
  type: AssetType | null;
  search: string;
  selectedOwner: UserRead | null;
  ownerOptions: UserRead[];
  isOwnerLoading: boolean;
  onStatusChange: (value: AssetStatus | null) => void;
  onTypeChange: (value: AssetType | null) => void;
  onSearchChange: (value: string) => void;
  onOwnerQueryChange: (value: string) => void;
  onOwnerSelect: (user: UserRead | null) => void;
  onCreate: () => void;
}

const statusOptions: FilterOption<AssetStatus>[] = [
  { label: 'All statuses', value: null },
  { label: 'Available', value: 'AVAILABLE' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'Retired', value: 'RETIRED' },
];

const typeOptions: FilterOption<AssetType>[] = [
  { label: 'All types', value: null },
  { label: 'Laptop', value: 'LAPTOP' },
  { label: 'Monitor', value: 'MONITOR' },
  { label: 'Peripheral', value: 'PERIPHERAL' },
];

export const AssetFiltersBar = ({
  status,
  type,
  search,
  selectedOwner,
  ownerOptions,
  isOwnerLoading,
  onStatusChange,
  onTypeChange,
  onSearchChange,
  onOwnerQueryChange,
  onOwnerSelect,
  onCreate,
}: AssetFiltersBarProps) => (
  <div className="asset-filters-bar">
    <Dropdown
      id="asset-filter-status"
      titleText="Status"
      label="Choose status"
      items={statusOptions}
      itemToString={item => (item ? item.label : '')}
      selectedItem={statusOptions.find(option => option.value === status) ?? statusOptions[0]}
      onChange={({ selectedItem }) =>
        onStatusChange((selectedItem as FilterOption<AssetStatus>)?.value ?? null)
      }
    />
    <Dropdown
      id="asset-filter-type"
      titleText="Type"
      label="Choose type"
      items={typeOptions}
      itemToString={item => (item ? item.label : '')}
      selectedItem={typeOptions.find(option => option.value === type) ?? typeOptions[0]}
      onChange={({ selectedItem }) =>
        onTypeChange((selectedItem as FilterOption<AssetType>)?.value ?? null)
      }
    />
    <Search
      id="asset-filter-search"
      labelText="Search"
      placeholder="Search by tag, brand, model, serial"
      value={search}
      onChange={event => onSearchChange(event.currentTarget.value)}
    />
    <ComboBox
      id="asset-filter-owner"
      titleText="Assigned to"
      placeholder="Search users"
      items={ownerOptions}
      itemToString={item =>
        item ? `${item.first_name} ${item.last_name} (${item.employee_id})` : ''
      }
      shouldFilterItem={() => true}
      onInputChange={value => onOwnerQueryChange(value ?? '')}
      onChange={({ selectedItem }) => onOwnerSelect(selectedItem as UserRead | null)}
      selectedItem={selectedOwner}
    />
    {isOwnerLoading ? <InlineLoading description="Searching users" /> : null}
    <Button kind="primary" onClick={onCreate}>
      Create asset
    </Button>
  </div>
);
