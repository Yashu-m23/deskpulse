import type { Category, Priority, TicketStatus } from '@/api/types';
import type { KbArticleRead, KbArticleSuggestResponse } from '@/api/kb';
import type { TicketRead, TicketMessageRead } from '@/api/tickets';

export type { Category, Priority, TicketStatus, TicketRead, TicketMessageRead, KbArticleRead };

export interface TicketCreateFormValues {
  subject: string;
  category: Category;
  description: string;
}

export interface KbAckDetail {
  message: string;
  requires_kb_ack: boolean;
  kb_suggestions: KbArticleRead[];
}

export type KbSuggestResult = KbArticleSuggestResponse | null;
