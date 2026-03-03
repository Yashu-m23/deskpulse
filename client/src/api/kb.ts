import { getJson } from './http';
import type { Category } from './types';

export interface KbArticleRead {
  id: number;
  title: string;
  content: string;
  category: Category;
  search_keywords?: string | null;
  search_vector?: string | null;
  is_published: boolean;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface KbArticleSuggestResponse {
  items: KbArticleRead[];
  total: number;
}

export const suggestKbArticles = (
  params: { query: string; category?: Category },
  token: string
) => {
  const search = new URLSearchParams();
  search.set('query', params.query);
  if (params.category) {
    search.set('category', params.category);
  }
  return getJson<KbArticleSuggestResponse>(`/kb-articles/suggest?${search.toString()}`, token);
};
