import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { InlineNotification } from '@/design-system';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { AccessDeniedState } from '@/features/employee-tickets/components';

import { AdminKbListView } from '../components';
import { useAdminKbListQuery, useDebouncedValue } from '../hooks';
import type { AdminKbStatusFilter, Category } from '../types';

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

export const AdminKbListContainer = () => {
  const navigate = useNavigate();
  const token = useAuthStore(state => state.token);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryOption>(CATEGORY_OPTIONS[0]);
  const [statusFilter, setStatusFilter] = useState<AdminKbStatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const debouncedSearch = useDebouncedValue(search, 300);
  const normalizedQuery = debouncedSearch.trim();
  const query = normalizedQuery.length >= 2 ? normalizedQuery : undefined;

  const offset = (page - 1) * pageSize;
  const listQuery = useAdminKbListQuery({
    query,
    category: category.value,
    statusFilter,
    limit: pageSize,
    offset,
  });

  const articles = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const error = listQuery.error;
  const errorMessage =
    error instanceof ApiError ? error.message : error ? 'Unable to load articles.' : null;

  const selectedCategory = useMemo(() => category, [category]);

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view the knowledge base."
        lowContrast
      />
    );
  }

  if (error instanceof ApiError && error.status === 403) {
    return (
      <AccessDeniedState
        title="Access denied"
        subtitle="You do not have access to manage knowledge base articles."
        backLabel="Back"
        onBack={() => navigate('/')}
      />
    );
  }

  return (
    <AdminKbListView
      articles={articles}
      total={total}
      error={errorMessage}
      isLoading={listQuery.isLoading}
      search={search}
      statusFilter={statusFilter}
      category={selectedCategory}
      categories={CATEGORY_OPTIONS}
      page={page}
      pageSize={pageSize}
      onSearchChange={value => {
        setSearch(value);
        setPage(1);
      }}
      onStatusChange={value => {
        setStatusFilter(value);
        setPage(1);
      }}
      onCategoryChange={option => {
        setCategory(option);
        setPage(1);
      }}
      onCreate={() => navigate('/admin/kb/new')}
      onPageChange={(nextPage, nextPageSize) => {
        setPage(nextPage);
        setPageSize(nextPageSize);
      }}
      onView={articleId => navigate(`/admin/kb/${articleId}`)}
    />
  );
};
