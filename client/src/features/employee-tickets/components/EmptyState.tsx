import type { ReactNode } from 'react';

import { Tile } from '@/design-system';

import './EmptyState.scss';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export const EmptyState = ({ title, description, action }: EmptyStateProps) => (
  <Tile className="empty-state">
    <div className="empty-state__content">
      <h3>{title}</h3>
      <p>{description}</p>
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  </Tile>
);
