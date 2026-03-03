import { ApiError } from '@/api/http';

export const mapSignInError = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Invalid email or password.';
    }
    if (error.status === 403) {
      return 'Your account cannot use the selected role.';
    }
    if (error.status === 503) {
      return 'Active Directory is unavailable. Try again later.';
    }
    return error.detail ?? 'Unable to sign in right now.';
  }
  return 'Unable to sign in right now.';
};
