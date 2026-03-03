import type { ComponentProps } from 'react';

import { Tag } from '@/design-system';
import type { TicketStatus } from '../types';

const STATUS_KIND: Record<TicketStatus, ComponentProps<typeof Tag>['type']> = {
  OPEN: 'cool-gray',
  ASSIGNED: 'cyan',
  IN_PROGRESS: 'blue',
  AWAITING_USER: 'teal',
  RESOLVED: 'green',
  CLOSED: 'gray',
};

export const TicketStatusTag = ({ status }: { status: TicketStatus }) => (
  <Tag type={STATUS_KIND[status]} size="sm">
    {status.replace('_', ' ')}
  </Tag>
);
