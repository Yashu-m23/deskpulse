import { Search } from '@carbon/icons-react';

import {
  Dropdown,
  InlineLoading,
  InlineNotification,
  TextInput,
} from '@/design-system';

import type { Category, KbArticleRead } from '../types';
import { KbArticleCard } from './KbArticleCard';
import { KbEmptyState } from './KbEmptyState';

import './KbBrowserView.scss';

interface CategoryOption {
  id: string;
  label: string;
  value?: Category;
}

interface KbBrowserViewProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  category: CategoryOption;
  categories: CategoryOption[];
  onCategoryChange: (option: CategoryOption) => void;
  articles: KbArticleRead[];
  isLoading: boolean;
  error?: string | null;
  isSearching: boolean;
  expandedId: number | null;
  onToggleExpand: (id: number) => void;
}

export const KbBrowserView = ({
  searchValue,
  onSearchChange,
  category,
  categories,
  onCategoryChange,
  articles,
  isLoading,
  error,
  isSearching,
  expandedId,
  onToggleExpand,
}: KbBrowserViewProps) => (
  <div className="kb-browser">
    <div className="kb-browser__header">
      <div>
        <h1>Knowledge Base</h1>
        <p>Browse articles and troubleshooting guides for common IT issues.</p>
      </div>
    </div>

    <div className="kb-browser__controls">
      <TextInput
        id="kb-search"
        labelText="Search knowledge base"
        placeholder="Search by topic, device, or issue"
        value={searchValue}
        onChange={event => onSearchChange(event.target.value)}
      />
      <div className="kb-browser__search-icon">
        <Search size={16} />
      </div>
      <Dropdown
        id="kb-category"
        titleText="Category"
        label="Select category"
        items={categories}
        itemToString={item => item?.label ?? ''}
        selectedItem={category}
        onChange={event => onCategoryChange(event.selectedItem as CategoryOption)}
      />
    </div>

    {isLoading ? <InlineLoading status="active" description="Loading articles" /> : null}

    {error ? (
      <InlineNotification
        kind="warning"
        title="Unable to load knowledge base"
        subtitle={error}
        lowContrast
      />
    ) : null}

    <div className="kb-browser__section">
      <div className="kb-browser__section-header">
        <h2>{isSearching ? 'Search results' : 'All articles'}</h2>
        {isSearching ? (
          <span>{articles.length} results</span>
        ) : (
          <span>{articles.length} articles</span>
        )}
      </div>

      {articles.length === 0 && !isLoading && !error ? (
        <KbEmptyState
          title={isSearching ? 'No results found' : 'No articles available'}
          description={
            isSearching
              ? 'Try adjusting your search terms or selecting a different category.'
              : 'Check back later for new knowledge base articles.'
          }
        />
      ) : (
        <div className="kb-browser__list">
          {articles.map(article => (
            <KbArticleCard
              key={article.id}
              article={article}
              isExpanded={expandedId === article.id}
              onToggle={() => onToggleExpand(article.id)}
            />
          ))}
        </div>
      )}
    </div>
  </div>
);
