import { Button, Dropdown, Search } from '@/design-system';

import type { AdminKbStatusFilter, Category } from '../types';

import './AdminKbFiltersBar.scss';

interface FilterOption<T> {
  label: string;
  value: T;
}

interface CategoryOption {
  id: string;
  label: string;
  value?: Category;
}

interface AdminKbFiltersBarProps {
  search: string;
  statusFilter: AdminKbStatusFilter;
  category: CategoryOption;
  categories: CategoryOption[];
  onSearchChange: (value: string) => void;
  onStatusChange: (value: AdminKbStatusFilter) => void;
  onCategoryChange: (option: CategoryOption) => void;
  onCreate: () => void;
}

const statusOptions: FilterOption<AdminKbStatusFilter>[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Published', value: 'PUBLISHED' },
  { label: 'Draft', value: 'DRAFT' },
];

export const AdminKbFiltersBar = ({
  search,
  statusFilter,
  category,
  categories,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onCreate,
}: AdminKbFiltersBarProps) => (
  <div className="admin-kb-filters">
    <Search
      id="admin-kb-search"
      labelText="Search articles"
      placeholder="Search by title, content, or keywords"
      value={search}
      onChange={event => onSearchChange(event.currentTarget.value)}
    />
    <Dropdown
      id="admin-kb-category"
      titleText="Category"
      label="Select category"
      items={categories}
      itemToString={item => item?.label ?? ''}
      selectedItem={category}
      onChange={event => onCategoryChange(event.selectedItem as CategoryOption)}
    />
    <Dropdown
      id="admin-kb-status"
      titleText="Status"
      label="Select status"
      items={statusOptions}
      itemToString={item => item?.label ?? ''}
      selectedItem={statusOptions.find(option => option.value === statusFilter) ?? statusOptions[0]}
      onChange={event =>
        onStatusChange((event.selectedItem as FilterOption<AdminKbStatusFilter>).value)
      }
    />
    <Button kind="primary" onClick={onCreate}>
      New article
    </Button>
  </div>
);
