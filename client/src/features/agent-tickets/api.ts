import { getJson, postJson } from '@/api/http';
import {
  addTicketMessage,
  type TicketMessageCreate,
  type TicketListResponse,
  type TicketRead,
} from '@/api/tickets';
import type { Category, Priority, TicketStatus } from '@/api/types';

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

export const listAgentTickets = (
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

export const updateTicketStatus = (
  ticketId: number,
  payload: { status: TicketStatus },
  token: string
) => postJson<TicketRead, { status: TicketStatus }>(`/tickets/${ticketId}/status`, payload, token);

export const addAgentTicketMessage = (
  ticketId: number,
  payload: TicketMessageCreate,
  token: string
) => addTicketMessage(ticketId, payload, token);
