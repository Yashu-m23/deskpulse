import type { AssetStatus, AssetType } from '@/api/types';

export interface UserRead {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  manager_id: number | null;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssetRead {
  id: number;
  asset_tag: string;
  type: AssetType;
  brand: string;
  model: string;
  serial_number: string;
  status: AssetStatus;
  created_at: string;
  updated_at: string;
  current_owner?: UserRead | null;
}

export interface AssetListResponse {
  items: AssetRead[];
  total: number;
}

export interface AssetAssignmentRead {
  id: number;
  asset_id: number;
  assigned_to: number;
  assigned_at: string;
  returned_at: string | null;
}

export interface AssetAssignmentWithUserRead extends AssetAssignmentRead {
  assigned_to_user: UserRead;
}

export interface AssetAssignmentListResponse {
  items: AssetAssignmentWithUserRead[];
  total: number;
}
