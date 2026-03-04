import { InformationFilled } from '@carbon/icons-react';
import { useState } from 'react';

import { Button, Checkbox, InlineLoading, InlineNotification, Tile } from '@/design-system';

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
}: KbSuggestionPanelProps) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const handleToggle = (articleId: number) => {
    setExpandedId(current => (current === articleId ? null : articleId));
  };

  return (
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
        {suggestions.map(article => {
          const isExpanded = expandedId === article.id;
          return (
            <li key={article.id} className="kb-panel__item">
              <div className="kb-panel__item-header">
                <div className="kb-panel__item-text">
                  <strong>{article.title}</strong>
                  <span>{article.category}</span>
                </div>
                <div className="kb-panel__actions">
                  <Button
                    kind="ghost"
                    size="sm"
                    onClick={() => handleToggle(article.id)}
                    aria-expanded={isExpanded}
                    aria-controls={`kb-content-${article.id}`}
                  >
                    {isExpanded ? 'Hide content' : 'See content'}
                  </Button>
                </div>
              </div>
              {isExpanded ? (
                <div id={`kb-content-${article.id}`} className="kb-panel__content">
                  {article.content?.trim() ? article.content : 'No content available.'}
                </div>
              ) : null}
            </li>
          );
        })}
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
};
