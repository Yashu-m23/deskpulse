export interface OnCallShiftRead {
  id: number;
  agent_id: number;
  team_lead_id?: number | null;
  starts_at: string;
  ends_at: string;
  created_at: string;
}

export interface OnCallShiftCreate {
  agent_id: number;
  team_lead_id?: number | null;
  starts_at: string;
  ends_at: string;
}

export interface OnCallShiftUpdate {
  agent_id?: number | null;
  team_lead_id?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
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
