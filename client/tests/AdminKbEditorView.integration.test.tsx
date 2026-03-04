import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AdminKbEditorView, UnsavedChangesModal } from '@/features/admin-kb/components';

const categories = [
  { id: 'select', label: 'Select category', value: undefined },
  { id: 'network', label: 'Network', value: 'NETWORK' as const },
];

describe('AdminKbEditorView', () => {
  it('disables publish toggle and save when required fields missing', () => {
    render(
      <AdminKbEditorView
        mode="create"
        form={{
          title: '',
          content: '',
          category: null,
          search_keywords: '',
          is_published: false,
        }}
        categories={categories}
        selectedCategory={categories[0]}
        isLoading={false}
        isSubmitting={false}
        isPublishDisabled
        error={null}
        successMessage={null}
        onTitleChange={() => {}}
        onContentChange={() => {}}
        onCategoryChange={() => {}}
        onKeywordsChange={() => {}}
        onPublishToggle={() => {}}
        onSubmit={() => {}}
        onCancel={() => {}}
      />
    );

    const toggle = screen.getByRole('switch', { name: 'Publish article' });
    expect(toggle).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
  });
});

describe('UnsavedChangesModal', () => {
  it('renders discard confirmation copy', () => {
    render(<UnsavedChangesModal open onConfirm={() => {}} onCancel={() => {}} />);

    expect(screen.getByText('Discard changes?')).toBeInTheDocument();
    expect(
      screen.getByText('Your edits have not been saved. Discard changes and leave this page?')
    ).toBeInTheDocument();
  });
});
