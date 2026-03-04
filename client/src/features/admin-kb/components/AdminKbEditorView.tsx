import {
  Button,
  Dropdown,
  InlineLoading,
  InlineNotification,
  TextArea,
  TextInput,
  Toggle,
} from '@/design-system';

import type { Category, KbEditorForm } from '../types';

import './AdminKbEditorView.scss';

interface CategoryOption {
  id: string;
  label: string;
  value?: Category;
}

interface AdminKbEditorViewProps {
  mode: 'create' | 'edit';
  form: KbEditorForm;
  categories: CategoryOption[];
  selectedCategory: CategoryOption;
  isLoading: boolean;
  isSubmitting: boolean;
  isPublishDisabled: boolean;
  error?: string | null;
  successMessage?: string | null;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onCategoryChange: (option: CategoryOption) => void;
  onKeywordsChange: (value: string) => void;
  onPublishToggle: (value: boolean) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export const AdminKbEditorView = ({
  mode,
  form,
  categories,
  selectedCategory,
  isLoading,
  isSubmitting,
  isPublishDisabled,
  error,
  successMessage,
  onTitleChange,
  onContentChange,
  onCategoryChange,
  onKeywordsChange,
  onPublishToggle,
  onSubmit,
  onCancel,
}: AdminKbEditorViewProps) => {
  if (isLoading) {
    return <InlineLoading status="active" description="Loading article" />;
  }

  return (
    <div className="admin-kb-editor">
      <div className="admin-kb-editor__header">
        <div>
          <p className="admin-kb-editor__eyebrow">IT Admin</p>
          <h1>{mode === 'create' ? 'Create article' : 'Edit article'}</h1>
          <p className="admin-kb-editor__subtitle">
            Draft clear, helpful guidance to deflect common support issues.
          </p>
        </div>
      </div>

      {successMessage ? (
        <InlineNotification
          kind="success"
          title="Saved"
          subtitle={successMessage}
          lowContrast
        />
      ) : null}

      {error ? (
        <InlineNotification
          kind="error"
          title="Unable to save article"
          subtitle={error}
          lowContrast
        />
      ) : null}

      <div className="admin-kb-editor__form">
        <TextInput
          id="kb-title"
          labelText="Title"
          placeholder="Enter a clear article title"
          value={form.title}
          onChange={event => onTitleChange(event.currentTarget.value)}
        />
        <Dropdown
          id="kb-category"
          titleText="Category"
          label="Select category"
          items={categories}
          itemToString={item => item?.label ?? ''}
          selectedItem={selectedCategory}
          onChange={event => onCategoryChange(event.selectedItem as CategoryOption)}
        />
        <TextArea
          id="kb-content"
          labelText="Content"
          placeholder="Write the troubleshooting steps or policy details"
          value={form.content}
          onChange={event => onContentChange(event.currentTarget.value)}
          rows={8}
        />
        <TextInput
          id="kb-keywords"
          labelText="Search keywords (optional)"
          placeholder="vpn, reset, credentials"
          value={form.search_keywords}
          onChange={event => onKeywordsChange(event.currentTarget.value)}
        />
        <Toggle
          id="kb-publish-toggle"
          labelText="Publish article"
          labelA="Draft"
          labelB="Published"
          toggled={form.is_published}
          onToggle={value => onPublishToggle(value)}
          disabled={isPublishDisabled}
        />
      </div>

      <div className="admin-kb-editor__actions">
        <Button kind="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          kind="primary"
          onClick={onSubmit}
          disabled={isSubmitting || isPublishDisabled}
        >
          {isSubmitting ? <InlineLoading description="Saving" /> : mode === 'create' ? 'Create' : 'Save'}
        </Button>
      </div>
    </div>
  );
};
