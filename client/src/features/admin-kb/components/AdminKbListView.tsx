import { DataTableSkeleton, InlineNotification, Pagination } from '@/design-system';
import { EmptyState } from '@/features/employee-tickets/components';

import type { AdminKbStatusFilter, Category, KbArticleRead } from '../types';
import { AdminKbFiltersBar } from './AdminKbFiltersBar';
import { AdminKbTable } from './AdminKbTable';

import './AdminKbListView.scss';

interface CategoryOption {
  id: string;
  label: string;
  value?: Category;
}

interface AdminKbListViewProps {
  articles: KbArticleRead[];
  total: number;
  error?: string | null;
  isLoading: boolean;
  search: string;
  statusFilter: AdminKbStatusFilter;
  category: CategoryOption;
  categories: CategoryOption[];
  page: number;
  pageSize: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: AdminKbStatusFilter) => void;
  onCategoryChange: (option: CategoryOption) => void;
  onCreate: () => void;
  onPageChange: (page: number, pageSize: number) => void;
  onView: (articleId: number) => void;
}

export const AdminKbListView = ({
  articles,
  total,
  error,
  isLoading,
  search,
  statusFilter,
  category,
  categories,
  page,
  pageSize,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onCreate,
  onPageChange,
  onView,
}: AdminKbListViewProps) => (
  <div className="admin-kb-list">
    <div className="admin-kb-list__header">
      <div>
        <p className="admin-kb-list__eyebrow">IT Admin</p>
        <h1>Knowledge Base</h1>
        <p className="admin-kb-list__subtitle">
          Create and publish articles to help employees resolve issues faster.
        </p>
      </div>
    </div>

    <AdminKbFiltersBar
      search={search}
      statusFilter={statusFilter}
      category={category}
      categories={categories}
      onSearchChange={onSearchChange}
      onStatusChange={onStatusChange}
      onCategoryChange={onCategoryChange}
      onCreate={onCreate}
    />

    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to load knowledge base"
        subtitle={error}
        lowContrast
      />
    ) : null}

    {!error && !isLoading && articles.length === 0 ? (
      <EmptyState
        title="No articles found"
        description="Try adjusting filters or create a new article."
      />
    ) : null}

    {isLoading ? <DataTableSkeleton columnCount={4} rowCount={6} /> : null}

    {!isLoading && articles.length > 0 ? (
      <AdminKbTable articles={articles} onView={onView} />
    ) : null}

    <div className="admin-kb-list__pagination">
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
