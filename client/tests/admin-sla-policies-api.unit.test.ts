import { describe, expect, it, vi } from 'vitest';

import { listSlaPolicies, updateSlaPolicy } from '@/api/slaPolicies';

const getJsonMock = vi.fn();
const putJsonMock = vi.fn();

vi.mock('@/api/http', () => ({
  getJson: (...args: unknown[]) => getJsonMock(...args),
  putJson: (...args: unknown[]) => putJsonMock(...args),
}));

describe('sla policies api', () => {
  it('lists policies', async () => {
    getJsonMock.mockResolvedValue([]);

    await listSlaPolicies('token');

    expect(getJsonMock).toHaveBeenCalledWith('/sla-policies', 'token');
  });

  it('updates policy', async () => {
    putJsonMock.mockResolvedValue({ priority: 'P1' });

    await updateSlaPolicy(
      'P1',
      { response_hours: 2, resolution_hours: 4 },
      'token'
    );

    expect(putJsonMock).toHaveBeenCalledWith(
      '/sla-policies/P1',
      { response_hours: 2, resolution_hours: 4 },
      'token'
    );
  });
});
