import { getJson, postJson, patchJson } from '@/api/http';
import type { OnCallShiftCreate, OnCallShiftRead, OnCallShiftUpdate, TeamAgent } from './types';

export const listOnCallShifts = (token: string) =>
  getJson<OnCallShiftRead[]>(`/on-call-shifts`, token);

export const createOnCallShift = (payload: OnCallShiftCreate, token: string) =>
  postJson<OnCallShiftRead, OnCallShiftCreate>(`/on-call-shifts`, payload, token);

export const updateOnCallShift = (shiftId: number, payload: OnCallShiftUpdate, token: string) =>
  patchJson<OnCallShiftRead, OnCallShiftUpdate>(`/on-call-shifts/${shiftId}`, payload, token);

export const listTeamAgents = (token: string) => getJson<TeamAgent[]>(`/teams/me/agents`, token);
