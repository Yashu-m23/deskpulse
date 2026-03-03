import { ApiError } from '@/api/http';

export const mapSignInError = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return '401 Invalid credentials';
    }
    if (error.status === 403) {
      return '403 Active role not permitted';
    }
    if (error.status === 503) {
      return '503 AD service unavailable';
    }
    if (typeof error.detail === 'string') {
      return error.detail;
    }
    return 'Unable to sign in right now.';
  }
  return 'Unable to sign in right now.';
};
