import { DataTable } from '@/design-system';

import type { KbArticleRead } from '../types';
import { KbStatusTag } from './KbStatusTag';
import { formatDateTime } from './formatters';

import './AdminKbTable.scss';

interface AdminKbTableProps {
  articles: KbArticleRead[];
  onView: (articleId: number) => void;
}

const columns = [
  { key: 'title', header: 'Title', width: '40%' },
  { key: 'category', header: 'Category' },
  { key: 'status', header: 'Status' },
  { key: 'updated_at', header: 'Updated At' },
];

export const AdminKbTable = ({ articles, onView }: AdminKbTableProps) => {
  const formatCategory = (value: string) =>
    value
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase());

  const rows = articles.map(article => ({
    id: article.id,
    title: article.title,
    category: formatCategory(article.category),
    status: <KbStatusTag isPublished={article.is_published} />,
    updated_at: formatDateTime(article.updated_at),
  }));

  return (
    <div className="admin-kb-table">
      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={row => onView(Number(row.id))}
      />
    </div>
  );
};
