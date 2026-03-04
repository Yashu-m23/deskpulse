import { getJson, postJson } from './http';
import type { Category, Priority, TicketStatus } from './types';

export interface TicketCreate {
  employee_id: string;
  category: Category;
  subject: string;
  description: string;
  assigned_agent_id?: number | null;
  kb_acknowledged?: boolean;
}

export interface TicketRead {
  id: number;
  ticket_number: string;
  requester_id: number;
  manager_id?: number | null;
  routing_department?: string | null;
  routing_reason?: string | null;
  category: Category;
  priority: Priority;
  status: TicketStatus;
  assigned_agent_id?: number | null;
  assigned_agent_name?: string | null;
  assigned_agent_employee_id?: string | null;
  requester_name?: string | null;
  requester_employee_id?: string | null;
  subject: string;
  description: string;
  due_response_at: string;
  due_resolution_at: string;
  first_response_at?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  created_at: string;
  updated_at: string;
  response_breached: boolean;
  resolution_breached: boolean;
  kb_suggestions?: unknown[];
}

export interface TicketListResponse {
  items: TicketRead[];
  total: number;
  limit: number;
  offset: number;
}

export interface TicketMessageCreate {
  sender_id: number;
  message_body: string;
  is_internal_note?: boolean;
}

export interface TicketMessageRead {
  id: number;
  ticket_id: number;
  sender_id: number;
  message_body: string;
  is_internal_note: boolean;
  created_at: string;
}

export interface TicketMessageListResponse {
  items: TicketMessageRead[];
  total: number;
}

export interface TicketAssignmentUserRead {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
}

export interface TicketAssignmentWithUserRead {
  id: number;
  ticket_id: number;
  assigned_at: string;
  unassigned_at?: string | null;
  assigned_to_user: TicketAssignmentUserRead;
}

export interface TicketAssignmentListResponse {
  items: TicketAssignmentWithUserRead[];
  total: number;
  limit: number;
}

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

export const createTicket = (payload: TicketCreate, token: string) =>
  postJson<TicketRead, TicketCreate>('/tickets', payload, token);

export const listTickets = (
  params: {
    requester_id?: number | null;
    status?: TicketStatus;
    priority?: Priority;
    category?: Category;
    limit?: number;
    offset?: number;
  },
  token: string
) => getJson<TicketListResponse>(`/tickets${buildQuery(params)}`, token);

export const getTicket = (ticketId: number, token: string) =>
  getJson<TicketRead>(`/tickets/${ticketId}`, token);

export const listTicketMessages = (ticketId: number, token: string) =>
  getJson<TicketMessageListResponse>(`/tickets/${ticketId}/messages`, token);

export const addTicketMessage = (ticketId: number, payload: TicketMessageCreate, token: string) =>
  postJson<TicketMessageRead, TicketMessageCreate>(`/tickets/${ticketId}/messages`, payload, token);

export const listTicketAssignments = (ticketId: number, token: string) =>
  getJson<TicketAssignmentListResponse>(`/tickets/${ticketId}/assignments`, token);
