import type { FormEvent } from 'react';

import {
  Button,
  InlineNotification,
  TextInput,
  Dropdown,
  TextArea,
} from '@/design-system';

import type { Category, KbArticleRead, TicketCreateFormValues } from '../types';
import { KbSuggestionPanel } from './KbSuggestionPanel';

import './TicketCreateView.scss';

interface TicketCreateViewProps {
  values: TicketCreateFormValues;
  categoryOptions: { id: string; label: string; value: Category }[];
  onChange: (field: keyof TicketCreateFormValues, value: string) => void;
  onCategoryChange: (value: Category) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  error?: string | null;
  fieldErrors: Partial<Record<keyof TicketCreateFormValues, string>>;
  suggestions: KbArticleRead[];
  suggestionsLoading?: boolean;
  suggestionsError?: string | null;
  showSuggestions: boolean;
  kbTitle: string;
  kbSubtitle?: string;
  kbAckLabel?: string;
  kbAckChecked?: boolean;
  onAckChange?: (checked: boolean) => void;
  onBack: () => void;
}

export const TicketCreateView = ({
  values,
  categoryOptions,
  onChange,
  onCategoryChange,
  onSubmit,
  isSubmitting,
  error,
  fieldErrors,
  suggestions,
  suggestionsLoading,
  suggestionsError,
  showSuggestions,
  kbTitle,
  kbSubtitle,
  kbAckLabel,
  kbAckChecked,
  onAckChange,
  onBack,
}: TicketCreateViewProps) => (
  <div className="ticket-create">
    <div className="ticket-create__header">
      <div>
        <p className="ticket-create__eyebrow">Employee Desk</p>
        <h1>Create a ticket</h1>
        <p className="ticket-create__subtitle">
          Share the issue details and check suggested KB articles before submitting.
        </p>
      </div>
      <Button kind="ghost" size="sm" onClick={onBack}>
        Back to tickets
      </Button>
    </div>

    <form className="ticket-create__form" onSubmit={onSubmit}>
      {error ? (
        <InlineNotification
          kind="error"
          title="Unable to create ticket"
          subtitle={error}
          lowContrast
          hideCloseButton
        />
      ) : null}

      <TextInput
        id="ticket-subject"
        labelText="Subject"
        value={values.subject}
        onChange={event => onChange('subject', event.target.value)}
        placeholder="Describe the issue"
        invalid={Boolean(fieldErrors.subject)}
        invalidText={fieldErrors.subject}
      />

      <Dropdown
        id="ticket-category"
        titleText="Category"
        label="Select a category"
        items={categoryOptions}
        itemToString={item => (item ? item.label : '')}
        selectedItem={categoryOptions.find(option => option.value === values.category)}
        onChange={({ selectedItem }) => {
          if (selectedItem) {
            onCategoryChange((selectedItem as { value: Category }).value);
          }
        }}
        invalid={Boolean(fieldErrors.category)}
        invalidText={fieldErrors.category}
      />

      <TextArea
        id="ticket-description"
        labelText="Description"
        value={values.description}
        onChange={event => onChange('description', event.target.value)}
        placeholder="Add details, device info, and any troubleshooting steps."
        invalid={Boolean(fieldErrors.description)}
        invalidText={fieldErrors.description}
      />

      <div className="ticket-create__actions">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : 'Submit ticket'}
        </Button>
      </div>
    </form>

    {showSuggestions ? (
      <KbSuggestionPanel
        title={kbTitle}
        subtitle={kbSubtitle}
        suggestions={suggestions}
        isLoading={suggestionsLoading}
        error={suggestionsError}
        acknowledgementLabel={kbAckLabel}
        acknowledgementChecked={kbAckChecked}
        onAcknowledgeChange={onAckChange}
      />
    ) : null}
  </div>
);
