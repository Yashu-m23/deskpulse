import { getJson } from './http';
import type { UserRead } from './assets';

export const searchUsers = (
  params: { q: string; active_only?: boolean },
  token: string
) => {
  const search = new URLSearchParams();
  search.set('q', params.q);
  if (params.active_only !== undefined) {
    search.set('active_only', String(params.active_only));
  }
  return getJson<UserRead[]>(`/users?${search.toString()}`, token);
};
