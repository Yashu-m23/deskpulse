import { getJson, patchJson, postJson } from '@/api/http';
import type { Category } from '@/api/types';
import type { KbArticleRead } from '@/api/kb';

import type { AdminKbListResponse, AdminKbStatusFilter } from './types';

export interface AdminKbListParams {
  query?: string;
  category?: Category;
  statusFilter?: AdminKbStatusFilter;
  limit?: number;
  offset?: number;
}

export interface AdminKbCreatePayload {
  title: string;
  content: string;
  category: Category;
  search_keywords?: string | null;
  is_published?: boolean;
}

export interface AdminKbUpdatePayload {
  title?: string | null;
  content?: string | null;
  category?: Category | null;
  search_keywords?: string | null;
  is_published?: boolean | null;
}

const mapStatusFilter = (statusFilter?: AdminKbStatusFilter) => {
  if (statusFilter === 'PUBLISHED') {
    return true;
  }
  if (statusFilter === 'DRAFT') {
    return false;
  }
  return null;
};

const buildQuery = (params: Record<string, string | number | boolean | null | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

export const listAdminKbArticles = (params: AdminKbListParams, token: string) => {
  const isPublished = mapStatusFilter(params.statusFilter);
  const query = buildQuery({
    query: params.query,
    category: params.category,
    is_published: isPublished,
    limit: params.limit,
    offset: params.offset,
  });
  return getJson<AdminKbListResponse>(`/kb-articles${query}`, token);
};

export const getAdminKbArticle = (articleId: number, token: string) =>
  getJson<KbArticleRead>(`/kb-articles/${articleId}`, token);

export const createAdminKbArticle = (payload: AdminKbCreatePayload, token: string) =>
  postJson<KbArticleRead, AdminKbCreatePayload>('/kb-articles', payload, token);

export const updateAdminKbArticle = (
  articleId: number,
  payload: AdminKbUpdatePayload,
  token: string
) => patchJson<KbArticleRead, AdminKbUpdatePayload>(`/kb-articles/${articleId}`, payload, token);
