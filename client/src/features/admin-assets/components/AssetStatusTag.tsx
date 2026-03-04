import { Tag } from '@/design-system';
import type { AssetStatus } from '@/api/types';

const statusMap: Record<AssetStatus, { label: string; kind: 'green' | 'blue' | 'gray' }> = {
  AVAILABLE: { label: 'Available', kind: 'green' },
  ASSIGNED: { label: 'Assigned', kind: 'blue' },
  RETIRED: { label: 'Retired', kind: 'gray' },
};

export const AssetStatusTag = ({ status }: { status: AssetStatus }) => {
  const config = statusMap[status];
  return <Tag type={config.kind}>{config.label}</Tag>;
};
