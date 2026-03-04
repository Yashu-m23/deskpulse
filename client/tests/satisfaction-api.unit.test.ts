import { describe, expect, it, vi } from 'vitest';

import {
  getSatisfactionSummary,
  submitSatisfaction,
  getTicketSatisfaction,
  listSatisfactionResponses,
} from '@/api/satisfaction';

const getJsonMock = vi.fn();
const postJsonMock = vi.fn();

vi.mock('@/api/http', () => ({
  getJson: (...args: unknown[]) => getJsonMock(...args),
  postJson: (...args: unknown[]) => postJsonMock(...args),
}));

describe('satisfaction api', () => {
  it('submits satisfaction without submitted_by', async () => {
    postJsonMock.mockResolvedValue({ ticket_id: 1 });

    await submitSatisfaction(
      1,
      { rating: 5, comment: 'Great' },
      'token'
    );

    expect(postJsonMock).toHaveBeenCalledWith(
      '/tickets/1/satisfaction',
      { rating: 5, comment: 'Great' },
      'token'
    );
  });

  it('fetches satisfaction summary', async () => {
    getJsonMock.mockResolvedValue({ items: [], total: 0 });

    await getSatisfactionSummary('token');

    expect(getJsonMock).toHaveBeenCalledWith('/satisfaction/summary', 'token');
  });

  it('fetches ticket satisfaction', async () => {
    getJsonMock.mockResolvedValue({ ticket_id: 1 });

    await getTicketSatisfaction(1, 'token');

    expect(getJsonMock).toHaveBeenCalledWith('/tickets/1/satisfaction', 'token');
  });

  it('lists satisfaction responses with pagination', async () => {
    getJsonMock.mockResolvedValue({ items: [], total: 0 });

    await listSatisfactionResponses({ limit: 10, offset: 20 }, 'token');

    expect(getJsonMock).toHaveBeenCalledWith('/satisfaction/responses?limit=10&offset=20', 'token');
  });
});
