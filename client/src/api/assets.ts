import type { AssetStatus, AssetType } from './types';
import { getJson, patchJson, postJson } from './http';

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

export interface AssetCreate {
  asset_tag: string;
  type: AssetType;
  brand: string;
  model: string;
  serial_number: string;
  status: AssetStatus;
}

export interface AssetUpdate {
  type?: AssetType;
  brand?: string;
  model?: string;
  serial_number?: string;
  status?: AssetStatus;
}

export interface AssetAssign {
  assigned_to: number;
}

export interface AssetAssignmentRead {
  id: number;
  asset_id: number;
  assigned_to: number;
  assigned_at: string;
  returned_at: string | null;
}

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

export interface AssetAssignmentWithUserRead extends AssetAssignmentRead {
  assigned_to_user: UserRead;
}

export interface AssetAssignmentListResponse {
  items: AssetAssignmentWithUserRead[];
  total: number;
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

export const listAssets = (
  params: {
    status?: AssetStatus | null;
    type?: AssetType | null;
    search?: string | null;
    assigned_to?: number | null;
    limit?: number;
    offset?: number;
  },
  token: string
) => {
  const query = buildQuery({
    status: params.status ?? undefined,
    type: params.type ?? undefined,
    search: params.search ?? undefined,
    assigned_to: params.assigned_to ?? undefined,
    limit: params.limit ?? undefined,
    offset: params.offset ?? undefined,
  });
  return getJson<AssetListResponse>(`/assets${query}`, token);
};

export const getAsset = (assetId: number, token: string) =>
  getJson<AssetRead>(`/assets/${assetId}`, token);

export const createAsset = (payload: AssetCreate, token: string) =>
  postJson<AssetRead, AssetCreate>('/assets', payload, token);

export const updateAsset = (assetId: number, payload: AssetUpdate, token: string) =>
  patchJson<AssetRead, AssetUpdate>(`/assets/${assetId}`, payload, token);

export const assignAsset = (assetId: number, payload: AssetAssign, token: string) =>
  postJson<AssetAssignmentRead, AssetAssign>(`/assets/${assetId}/assign`, payload, token);

export const returnAsset = (assetId: number, token: string) =>
  postJson<AssetAssignmentRead, Record<string, never>>(
    `/assets/${assetId}/return`,
    {},
    token
  );

export const listAssetAssignments = (assetId: number, token: string) =>
  getJson<AssetAssignmentListResponse>(`/assets/${assetId}/assignments`, token);
