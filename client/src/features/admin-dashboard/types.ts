export type DashboardTimeWindow = '7d' | '30d';

export interface DashboardRange {
  start: string;
  end: string;
}

export interface DashboardTicketsCreated {
  total: number;
  by_priority: Record<string, number>;
  by_category: Record<string, number>;
}

export interface DashboardTicketsOpenNow {
  total: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
}

export interface DashboardSlaBreachedOpen {
  response: number;
  resolution: number;
}

export interface DashboardSummary {
  time_window: DashboardTimeWindow;
  timezone: string;
  generated_at: string;
  range: DashboardRange;
  tickets: {
    created_in_window: DashboardTicketsCreated;
    open_now: DashboardTicketsOpenNow;
  };
  sla: {
    breached_open_now: DashboardSlaBreachedOpen;
  };
  assets: {
    total: number;
    assigned: number;
  };
  kb: {
    total: number;
    published: number;
  };
  satisfaction: {
    avg_rating: number | null;
    responses: number;
  };
}
