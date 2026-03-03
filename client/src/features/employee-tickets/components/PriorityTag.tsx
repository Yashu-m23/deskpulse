import type { ComponentProps } from 'react';

import { Tag } from '@/design-system';
import type { Priority } from '../types';

const PRIORITY_KIND: Record<Priority, ComponentProps<typeof Tag>['type']> = {
  P1: 'red',
  P2: 'magenta',
  P3: 'purple',
  P4: 'cool-gray',
};

export const PriorityTag = ({ priority }: { priority: Priority }) => (
  <Tag type={PRIORITY_KIND[priority]} size="sm">
    {priority}
  </Tag>
);
