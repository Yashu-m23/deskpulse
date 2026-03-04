import { getJson, postJson } from './http';

export interface TicketSatisfactionCreate {
  rating: number;
  comment?: string | null;
}

export interface TicketSatisfactionRead {
  ticket_id: number;
  rating: number;
  comment: string | null;
  submitted_by: number;
  submitted_at: string;
}

export interface SatisfactionSummaryItem {
  assignee_id: number | null;
  assignee_name?: string | null;
  average_rating: number;
  total_responses: number;
}

export interface SatisfactionSummaryResponse {
  items: SatisfactionSummaryItem[];
  total: number;
}

export interface TicketSatisfactionDetail {
  ticket_id: number;
  ticket_number: string;
  subject: string;
  status: string;
  requester_id: number;
  assignee_id: number | null;
  assignee_name?: string | null;
  rating: number;
  comment: string | null;
  submitted_by: number;
  submitted_at: string;
}

export interface SatisfactionResponseListResponse {
  items: TicketSatisfactionDetail[];
  total: number;
}

export const submitSatisfaction = (
  ticketId: number,
  payload: TicketSatisfactionCreate,
  token: string
) =>
  postJson<TicketSatisfactionRead, TicketSatisfactionCreate>(
    `/tickets/${ticketId}/satisfaction`,
    payload,
    token
  );

export const getSatisfactionSummary = (token: string) =>
  getJson<SatisfactionSummaryResponse>('/satisfaction/summary', token);

export const getTicketSatisfaction = (ticketId: number, token: string) =>
  getJson<TicketSatisfactionDetail>(`/tickets/${ticketId}/satisfaction`, token);

export const listSatisfactionResponses = (
  params: { limit?: number; offset?: number },
  token: string
) => {
  const search = new URLSearchParams();
  if (params.limit !== undefined) {
    search.set('limit', String(params.limit));
  }
  if (params.offset !== undefined) {
    search.set('offset', String(params.offset));
  }
  const query = search.toString();
  return getJson<SatisfactionResponseListResponse>(
    `/satisfaction/responses${query ? `?${query}` : ''}`,
    token
  );
};
