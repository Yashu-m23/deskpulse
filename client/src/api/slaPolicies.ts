import type { SlaPolicyRead, SlaPolicyUpdate, Priority } from './types';
import { getJson, putJson } from './http';

export const listSlaPolicies = (token: string) =>
  getJson<SlaPolicyRead[]>('/sla-policies', token);

export const updateSlaPolicy = (priority: Priority, payload: SlaPolicyUpdate, token: string) =>
  putJson<SlaPolicyRead, SlaPolicyUpdate>(`/sla-policies/${priority}`, payload, token);
