import { getJson, postJson } from '@/api/http';
import {
  addTicketMessage,
  type TicketMessageCreate,
  type TicketMessageListResponse,
  type TicketListResponse,
  type TicketRead,
} from '@/api/tickets';
import type { Category, Priority, TicketStatus } from '@/api/types';
import type { TeamAgent } from './types';

const buildQuery = (params: Record<string, string | number | undefined | null>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

export const listTeamTickets = (
  params: {
    status?: TicketStatus | null;
    priority?: Priority | null;
    category?: Category | null;
    limit?: number;
    offset?: number;
  },
  token: string
) => {
  const query = buildQuery({
    status: params.status ?? undefined,
    priority: params.priority ?? undefined,
    category: params.category ?? undefined,
    limit: params.limit ?? undefined,
    offset: params.offset ?? undefined,
  });
  return getJson<TicketListResponse>(`/tickets${query}`, token);
};

export const getTicket = (ticketId: number, token: string) =>
  getJson<TicketRead>(`/tickets/${ticketId}`, token);

export const listTicketMessages = (ticketId: number, token: string) =>
  getJson<TicketMessageListResponse>(`/tickets/${ticketId}/messages`, token);

export const addLeadTicketMessage = (
  ticketId: number,
  payload: TicketMessageCreate,
  token: string
) => addTicketMessage(ticketId, payload, token);

export const assignTicket = (
  ticketId: number,
  payload: { assigned_agent_id: number },
  token: string
) =>
  postJson<TicketRead, { assigned_agent_id: number }>(
    `/tickets/${ticketId}/assign`,
    payload,
    token
  );

export const listTeamAgents = (token: string) => getJson<TeamAgent[]>(`/teams/me/agents`, token);
