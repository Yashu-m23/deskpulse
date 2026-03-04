import { Tile } from '@/design-system';
import { WarningAltFilled, Time, UserAvatar } from '@carbon/icons-react';

import './LeadSummaryCards.scss';

interface SummaryCounts {
  breached: number;
  dueSoon: number;
  unassigned: number;
}

type SummaryFilter = 'BREACHED' | 'DUE_SOON' | 'UNASSIGNED' | null;

interface LeadSummaryCardsProps {
  counts: SummaryCounts;
  activeFilter: SummaryFilter;
  onFilterChange: (filter: SummaryFilter) => void;
}

const cards = [
  {
    key: 'BREACHED',
    label: 'Breached',
    icon: WarningAltFilled,
  },
  {
    key: 'DUE_SOON',
    label: 'Due soon',
    icon: Time,
  },
  {
    key: 'UNASSIGNED',
    label: 'Unassigned',
    icon: UserAvatar,
  },
] as const;

export const LeadSummaryCards = ({
  counts,
  activeFilter,
  onFilterChange,
}: LeadSummaryCardsProps) => (
  <div className="lead-summary-cards">
    {cards.map(card => {
      const Icon = card.icon;
      const isActive = activeFilter === card.key;
      const count =
        card.key === 'BREACHED'
          ? counts.breached
          : card.key === 'DUE_SOON'
            ? counts.dueSoon
            : counts.unassigned;
      return (
        <button
          key={card.key}
          type="button"
          className={`lead-summary-cards__button${isActive ? ' lead-summary-cards__button--active' : ''}`}
          onClick={() => onFilterChange(isActive ? null : card.key)}
        >
          <Tile className="lead-summary-cards__tile">
            <div className="lead-summary-cards__tile-header">
              <Icon size={20} />
              <span>{card.label}</span>
            </div>
            <div className="lead-summary-cards__tile-count">{count}</div>
          </Tile>
        </button>
      );
    })}
  </div>
);
