import type { Category, Priority, TicketStatus } from '@/api/types';
import type { TicketListResponse, TicketMessageRead, TicketRead } from '@/api/tickets';

export type { Category, Priority, TicketStatus, TicketRead, TicketMessageRead, TicketListResponse };

export interface TicketStatusOption {
  label: string;
  value: TicketStatus;
}

export interface TicketFilterOption<T> {
  label: string;
  value: T | null;
}
