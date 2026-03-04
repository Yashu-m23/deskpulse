import type { SlaPolicyRead } from '@/api/types';

export type SlaPolicyRow = SlaPolicyRead;

export interface SlaPolicyDraft {
  response_hours: string;
  resolution_hours: string;
}

export interface SlaPolicyRowErrors {
  response?: string;
  resolution?: string;
  row?: string;
}
