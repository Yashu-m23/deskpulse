import { Tile } from '@/design-system';

import './KbEmptyState.scss';

interface KbEmptyStateProps {
  title: string;
  description: string;
}

export const KbEmptyState = ({ title, description }: KbEmptyStateProps) => (
  <Tile className="kb-empty">
    <h3>{title}</h3>
    <p>{description}</p>
  </Tile>
);
