import { useMemo, useState } from 'react';

import { useDebouncedValue } from '@/features/employee-tickets/hooks/useDebouncedValue';

import { KbBrowserView } from '../components';
import { useKbListQuery, useKbSearchQuery } from '../hooks';
import type { Category } from '../types';

interface CategoryOption {
  id: string;
  label: string;
  value?: Category;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  { id: 'all', label: 'All', value: undefined },
  { id: 'hardware', label: 'Hardware', value: 'HARDWARE' },
  { id: 'software', label: 'Software', value: 'SOFTWARE' },
  { id: 'network', label: 'Network', value: 'NETWORK' },
  { id: 'access', label: 'Access', value: 'ACCESS' },
];

export const KbBrowserContainer = () => {
  const [searchValue, setSearchValue] = useState('');
  const [category, setCategory] = useState<CategoryOption>(CATEGORY_OPTIONS[0]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const debouncedQuery = useDebouncedValue(searchValue, 400);

  const listQuery = useKbListQuery(category.value);
  const searchQuery = useKbSearchQuery(debouncedQuery, category.value);

  const isSearching = debouncedQuery.trim().length >= 3;
  const articles = useMemo(() => {
    if (isSearching) {
      return searchQuery.data?.items ?? [];
    }
    return listQuery.data?.items ?? [];
  }, [isSearching, listQuery.data?.items, searchQuery.data?.items]);

  const isLoading = isSearching ? searchQuery.isLoading : listQuery.isLoading;
  const error = (isSearching ? searchQuery.error : listQuery.error) as Error | null;

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    setExpandedId(null);
  };

  const handleCategoryChange = (option: CategoryOption) => {
    setCategory(option);
    setExpandedId(null);
  };

  return (
    <KbBrowserView
      searchValue={searchValue}
      onSearchChange={handleSearchChange}
      category={category}
      categories={CATEGORY_OPTIONS}
      onCategoryChange={handleCategoryChange}
      articles={articles}
      isLoading={isLoading}
      error={error ? error.message : null}
      isSearching={isSearching}
      expandedId={expandedId}
      onToggleExpand={id => setExpandedId(current => (current === id ? null : id))}
    />
  );
};
