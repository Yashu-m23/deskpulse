import type { Category } from '@/api/types';
import type { KbArticleRead } from '@/api/kb';

export type { Category, KbArticleRead };

export type AdminKbStatusFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';

export interface KbEditorForm {
  title: string;
  content: string;
  category: Category | null;
  search_keywords: string;
  is_published: boolean;
}

export interface AdminKbListResponse {
  items: KbArticleRead[];
  total: number;
  limit: number;
  offset: number;
}
