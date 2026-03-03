import { describe, expect, it } from 'vitest';

import { ApiError } from '@/api/http';

import { mapSignInError } from './utils';

describe('mapSignInError', () => {
  it('maps 401 to invalid credentials message', () => {
    const error = new ApiError('Invalid credentials', 401, 'Invalid credentials');
    expect(mapSignInError(error)).toBe('Invalid email or password.');
  });

  it('maps 403 to role error message', () => {
    const error = new ApiError('Active role not permitted', 403, 'Active role not permitted');
    expect(mapSignInError(error)).toBe('Your account cannot use the selected role.');
  });

  it('maps 503 to AD unavailable message', () => {
    const error = new ApiError('AD service unavailable', 503, 'AD service unavailable');
    expect(mapSignInError(error)).toBe('Active Directory is unavailable. Try again later.');
  });

  it('falls back to default message for unknown errors', () => {
    expect(mapSignInError(new Error('boom'))).toBe('Unable to sign in right now.');
  });
});
