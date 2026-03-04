import type { Category, Priority, TicketStatus } from '@/api/types';
import type {
  TicketAssignmentListResponse,
  TicketAssignmentWithUserRead,
  TicketListResponse,
  TicketMessageRead,
  TicketRead,
} from '@/api/tickets';

export type {
  Category,
  Priority,
  TicketStatus,
  TicketRead,
  TicketMessageRead,
  TicketListResponse,
  TicketAssignmentListResponse,
  TicketAssignmentWithUserRead,
};

export type SlaFilter = 'ALL' | 'BREACHED' | 'DUE_SOON';

export interface TicketStatusOption {
  label: string;
  value: TicketStatus;
}

export interface TicketFilterOption<T> {
  label: string;
  value: T | null;
}

export interface AgentOption {
  id: number;
  label: string;
  value: number;
  employeeId?: string | null;
}

export interface TeamAgent {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  is_active: boolean;
}
