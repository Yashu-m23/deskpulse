import { Button, Tag, Tile } from '@/design-system';

import type { KbArticleRead } from '../types';

import './KbArticleCard.scss';

const CATEGORY_KIND: Record<string, 'cool-gray' | 'teal' | 'purple' | 'green'> = {
  HARDWARE: 'cool-gray',
  SOFTWARE: 'purple',
  NETWORK: 'teal',
  ACCESS: 'green',
};

interface KbArticleCardProps {
  article: KbArticleRead;
  isExpanded: boolean;
  onToggle: () => void;
}

export const KbArticleCard = ({ article, isExpanded, onToggle }: KbArticleCardProps) => (
  <Tile className="kb-article-card">
    <div className="kb-article-card__header">
      <div>
        <h3>{article.title}</h3>
        <Tag type={CATEGORY_KIND[article.category] ?? 'cool-gray'} size="sm">
          {article.category}
        </Tag>
      </div>
      <Button
        kind="ghost"
        size="sm"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={`kb-article-content-${article.id}`}
      >
        {isExpanded ? 'Hide content' : 'See content'}
      </Button>
    </div>
    {isExpanded ? (
      <div id={`kb-article-content-${article.id}`} className="kb-article-card__content">
        {article.content?.trim() ? article.content : 'No content available.'}
      </div>
    ) : null}
  </Tile>
);
