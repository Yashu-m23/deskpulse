import { InformationFilled } from '@carbon/icons-react';

import { Checkbox, InlineLoading, InlineNotification, Tile } from '@/design-system';

import type { KbArticleRead } from '../types';

import './KbSuggestionPanel.scss';

interface KbSuggestionPanelProps {
  title: string;
  subtitle?: string;
  suggestions: KbArticleRead[];
  isLoading?: boolean;
  error?: string | null;
  acknowledgementLabel?: string;
  acknowledgementChecked?: boolean;
  onAcknowledgeChange?: (checked: boolean) => void;
}

export const KbSuggestionPanel = ({
  title,
  subtitle,
  suggestions,
  isLoading,
  error,
  acknowledgementLabel,
  acknowledgementChecked,
  onAcknowledgeChange,
}: KbSuggestionPanelProps) => (
  <Tile className="kb-panel">
    <div className="kb-panel__header">
      <InformationFilled size={20} />
      <div>
        <h3>{title}</h3>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </div>

    {isLoading ? <InlineLoading status="active" description="Finding helpful articles" /> : null}

    {error ? (
      <InlineNotification
        kind="warning"
        title="Unable to load suggestions"
        subtitle={error}
        lowContrast
      />
    ) : null}

    <ul className="kb-panel__list">
      {suggestions.map(article => (
        <li key={article.id} className="kb-panel__item">
          <strong>{article.title}</strong>
          <span>{article.category}</span>
        </li>
      ))}
      {suggestions.length === 0 && !isLoading ? (
        <li className="kb-panel__empty">No suggestions available.</li>
      ) : null}
    </ul>

    {acknowledgementLabel && onAcknowledgeChange ? (
      <div className="kb-panel__ack">
        <Checkbox
          id="kb-ack-checkbox"
          labelText={acknowledgementLabel}
          checked={Boolean(acknowledgementChecked)}
          onChange={event => onAcknowledgeChange(event.target.checked)}
        />
      </div>
    ) : null}
  </Tile>
);
