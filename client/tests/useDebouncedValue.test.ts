import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

import { useDebouncedValue } from '@/features/employee-tickets/hooks/useDebouncedValue';

describe('useDebouncedValue', () => {
  it('updates value after delay', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
      initialProps: { value: 'start' },
    });

    expect(result.current).toBe('start');

    rerender({ value: 'next' });
    expect(result.current).toBe('start');

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current).toBe('next');
    vi.useRealTimers();
  });
});
