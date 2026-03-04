import { Tile } from '@/design-system';
import { SkeletonText } from '@carbon/react';

import './LeadSummaryCards.scss';

export const LeadSummarySkeleton = () => (
  <div className="lead-summary-cards">
    {[0, 1, 2].map(item => (
      <Tile key={item} className="lead-summary-cards__tile">
        <SkeletonText heading width="60%" />
        <SkeletonText width="30%" />
      </Tile>
    ))}
  </div>
);
