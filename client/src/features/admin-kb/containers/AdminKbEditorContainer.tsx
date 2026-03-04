import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { Button, InlineNotification } from '@/design-system';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/authStore';
import { AccessDeniedState, EmptyState } from '@/features/employee-tickets/components';

import { AdminKbEditorView, UnsavedChangesModal } from '../components';
import {
  useAdminKbArticleQuery,
  useCreateAdminKbArticleMutation,
  useUpdateAdminKbArticleMutation,
} from '../hooks';
import type { Category, KbEditorForm } from '../types';

interface CategoryOption {
  id: string;
  label: string;
  value?: Category;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  { id: 'select', label: 'Select category', value: undefined },
  { id: 'hardware', label: 'Hardware', value: 'HARDWARE' },
  { id: 'software', label: 'Software', value: 'SOFTWARE' },
  { id: 'network', label: 'Network', value: 'NETWORK' },
  { id: 'access', label: 'Access', value: 'ACCESS' },
];

const buildSnapshot = (form: KbEditorForm) => ({
  title: form.title,
  content: form.content,
  category: form.category,
  search_keywords: form.search_keywords,
  is_published: form.is_published,
});

const isEqualSnapshot = (
  a: ReturnType<typeof buildSnapshot>,
  b: ReturnType<typeof buildSnapshot>
) =>
  a.title === b.title &&
  a.content === b.content &&
  a.category === b.category &&
  a.search_keywords === b.search_keywords &&
  a.is_published === b.is_published;

export const AdminKbEditorContainer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { articleId } = useParams();
  const token = useAuthStore(state => state.token);

  const parsedId = articleId && !Number.isNaN(Number(articleId)) ? Number(articleId) : null;
  const isCreate = !parsedId;

  const [draft, setDraft] = useState<Partial<KbEditorForm>>({});
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [allowNavigation, setAllowNavigation] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<
    { type: 'path'; to: string } | { type: 'delta'; delta: number } | null
  >(null);

  const lastPathRef = useRef(`${location.pathname}${location.search}${location.hash}`);

  const articleQuery = useAdminKbArticleQuery(parsedId);
  const createMutation = useCreateAdminKbArticleMutation();
  const updateMutation = useUpdateAdminKbArticleMutation(parsedId ?? 0);

  const isLoading = !isCreate && articleQuery.isLoading && !articleQuery.data;
  const fetchError = articleQuery.error as ApiError | null;

  const baseForm: KbEditorForm = useMemo(() => {
    if (!isCreate && articleQuery.data) {
      return {
        title: articleQuery.data.title,
        content: articleQuery.data.content,
        category: articleQuery.data.category,
        search_keywords: articleQuery.data.search_keywords ?? '',
        is_published: articleQuery.data.is_published,
      };
    }
    return {
      title: '',
      content: '',
      category: null,
      search_keywords: '',
      is_published: false,
    };
  }, [articleQuery.data, isCreate]);

  const form: KbEditorForm = useMemo(
    () => ({
      title: draft.title ?? baseForm.title,
      content: draft.content ?? baseForm.content,
      category: draft.category ?? baseForm.category,
      search_keywords: draft.search_keywords ?? baseForm.search_keywords,
      is_published: draft.is_published ?? baseForm.is_published,
    }),
    [baseForm, draft]
  );

  const selectedCategory =
    CATEGORY_OPTIONS.find(option => option.value === form.category) ?? CATEGORY_OPTIONS[0];

  const isValid =
    form.title.trim().length > 0 && form.content.trim().length > 0 && Boolean(form.category);

  const isPublishDisabled = !isValid;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const initialSnapshot = useMemo(() => buildSnapshot(baseForm), [baseForm]);
  const snapshot = useMemo(() => buildSnapshot(form), [form]);
  const isDirty = !isEqualSnapshot(initialSnapshot, snapshot);

  useEffect(() => {
    lastPathRef.current = `${location.pathname}${location.search}${location.hash}`;
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!isDirty || allowNavigation) {
      return;
    }

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) {
        return;
      }
      if (event.button !== 0) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor || !anchor.href) {
        return;
      }
      if (anchor.target && anchor.target !== '_self') {
        return;
      }
      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) {
        return;
      }
      const nextPath = `${url.pathname}${url.search}${url.hash}`;
      const currentPath = `${location.pathname}${location.search}${location.hash}`;
      if (nextPath === currentPath) {
        return;
      }
      event.preventDefault();
      setPendingNavigation({ type: 'path', to: nextPath });
      setShowUnsavedModal(true);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [allowNavigation, isDirty, location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!isDirty || allowNavigation) {
      return;
    }
    const handlePopState = () => {
      const previousPath = lastPathRef.current;
      setPendingNavigation({ type: 'delta', delta: -1 });
      setShowUnsavedModal(true);
      navigate(previousPath, { replace: true });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [allowNavigation, isDirty, navigate]);

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to manage knowledge base articles."
        lowContrast
      />
    );
  }

  if (fetchError instanceof ApiError && fetchError.status === 403) {
    return (
      <AccessDeniedState
        title="Access denied"
        subtitle="You do not have access to manage knowledge base articles."
        backLabel="Back"
        onBack={() => navigate('/')}
      />
    );
  }

  if (fetchError instanceof ApiError && fetchError.status === 404) {
    return (
      <EmptyState
        title="Article not found"
        description="The knowledge base article you requested does not exist."
        action={
          <Button kind="primary" onClick={() => navigate('/admin/kb')}>
            Back to list
          </Button>
        }
      />
    );
  }

  const handleSubmit = () => {
    setError(null);
    setSuccessMessage(null);
    if (!isValid) {
      setError('Please complete the required fields before saving.');
      return;
    }

    if (isCreate) {
      createMutation.mutate(
        {
          title: form.title.trim(),
          content: form.content.trim(),
          category: form.category as Category,
          search_keywords: form.search_keywords.trim() || null,
          is_published: form.is_published,
        },
        {
          onSuccess: article => {
            setAllowNavigation(true);
            navigate(`/admin/kb/${article.id}`);
          },
          onError: err => {
            const apiError = err as ApiError;
            setError(apiError.message || 'Unable to create article.');
          },
        }
      );
      return;
    }

    updateMutation.mutate(
      {
        title: form.title.trim(),
        content: form.content.trim(),
        category: form.category as Category,
        search_keywords: form.search_keywords.trim() || null,
        is_published: form.is_published,
      },
      {
        onSuccess: () => {
          setDraft({});
          setSuccessMessage('Changes saved.');
        },
        onError: err => {
          const apiError = err as ApiError;
          setError(apiError.message || 'Unable to update article.');
        },
      }
    );
  };

  return (
    <>
      <AdminKbEditorView
        mode={isCreate ? 'create' : 'edit'}
        form={form}
        categories={CATEGORY_OPTIONS}
        selectedCategory={selectedCategory}
        isLoading={isLoading}
        isSubmitting={isSubmitting}
        isPublishDisabled={isPublishDisabled}
        error={error}
        successMessage={successMessage}
        onTitleChange={value => {
          setDraft(current => ({ ...current, title: value }));
          setError(null);
        }}
        onContentChange={value => {
          setDraft(current => ({ ...current, content: value }));
          setError(null);
        }}
        onCategoryChange={option => {
          setDraft(current => ({ ...current, category: option.value ?? null }));
          setError(null);
        }}
        onKeywordsChange={value => {
          setDraft(current => ({ ...current, search_keywords: value }));
        }}
        onPublishToggle={value => setDraft(current => ({ ...current, is_published: value }))}
        onSubmit={handleSubmit}
        onCancel={() => {
          if (!isDirty) {
            navigate('/admin/kb');
            return;
          }
          setPendingNavigation({ type: 'path', to: '/admin/kb' });
          setShowUnsavedModal(true);
        }}
      />
      <UnsavedChangesModal
        open={showUnsavedModal}
        onCancel={() => {
          setShowUnsavedModal(false);
        }}
        onConfirm={() => {
          setShowUnsavedModal(false);
          if (!pendingNavigation) {
            return;
          }
          setAllowNavigation(true);
          if (pendingNavigation.type === 'path') {
            navigate(pendingNavigation.to);
          } else {
            navigate(pendingNavigation.delta);
          }
          setPendingNavigation(null);
          setTimeout(() => setAllowNavigation(false), 0);
        }}
      />
    </>
  );
};
