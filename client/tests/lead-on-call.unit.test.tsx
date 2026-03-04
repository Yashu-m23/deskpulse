import { describe, expect, it } from 'vitest';

import { buildIsoFromLocal, getShiftStatus } from '@/features/lead-on-call/utils';

describe('lead-on-call utils', () => {
  it('builds ISO from local date and time', () => {
    const date = new Date(2026, 2, 3); // March 3, 2026
    const iso = buildIsoFromLocal(date, '09:30');
    expect(iso).toContain('T');
  });

  it('determines active status correctly', () => {
    const now = new Date('2026-03-03T10:00:00Z').getTime();
    const status = getShiftStatus('2026-03-03T09:00:00Z', '2026-03-03T12:00:00Z', now);
    expect(status).toBe('Active');
  });
});
