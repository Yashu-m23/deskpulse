import { describe, expect, it, vi } from 'vitest';

import {
  createAdminKbArticle,
  listAdminKbArticles,
  updateAdminKbArticle,
} from '@/features/admin-kb/api';

const getJsonMock = vi.fn();
const postJsonMock = vi.fn();
const patchJsonMock = vi.fn();

vi.mock('@/api/http', () => ({
  getJson: (...args: unknown[]) => getJsonMock(...args),
  postJson: (...args: unknown[]) => postJsonMock(...args),
  patchJson: (...args: unknown[]) => patchJsonMock(...args),
}));

describe('admin-kb api', () => {
  it('maps statusFilter to is_published query param', async () => {
    getJsonMock.mockResolvedValue({ items: [], total: 0, limit: 10, offset: 0 });

    await listAdminKbArticles(
      {
        query: 'vpn',
        category: 'NETWORK',
        statusFilter: 'DRAFT',
        limit: 10,
        offset: 20,
      },
      'token'
    );

    expect(getJsonMock).toHaveBeenCalledWith(
      '/kb-articles?query=vpn&category=NETWORK&is_published=false&limit=10&offset=20',
      'token'
    );
  });

  it('omits is_published when statusFilter is ALL', async () => {
    getJsonMock.mockResolvedValue({ items: [], total: 0, limit: 10, offset: 0 });

    await listAdminKbArticles({ statusFilter: 'ALL', limit: 10, offset: 0 }, 'token');

    expect(getJsonMock).toHaveBeenCalledWith('/kb-articles?limit=10&offset=0', 'token');
  });

  it('create sends only form payload', async () => {
    postJsonMock.mockResolvedValue({ id: 1 });

    await createAdminKbArticle(
      {
        title: 'Reset VPN',
        content: 'Steps',
        category: 'NETWORK',
        search_keywords: 'vpn reset',
        is_published: true,
      },
      'token'
    );

    expect(postJsonMock).toHaveBeenCalledWith(
      '/kb-articles',
      {
        title: 'Reset VPN',
        content: 'Steps',
        category: 'NETWORK',
        search_keywords: 'vpn reset',
        is_published: true,
      },
      'token'
    );
  });

  it('update sends patch payload only', async () => {
    patchJsonMock.mockResolvedValue({ id: 1 });

    await updateAdminKbArticle(
      12,
      {
        title: 'Updated',
        is_published: false,
      },
      'token'
    );

    expect(patchJsonMock).toHaveBeenCalledWith(
      '/kb-articles/12',
      {
        title: 'Updated',
        is_published: false,
      },
      'token'
    );
  });
});
