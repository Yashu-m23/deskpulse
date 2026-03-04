import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { InlineNotification } from '@/design-system';
import { ApiError } from '@/api/http';
import type { Priority } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';
import { AccessDeniedState } from '@/features/employee-tickets/components';

import { AdminSlaPoliciesView } from '../components';
import { useSlaPoliciesQuery, useUpdateSlaPolicyMutation } from '../hooks';
import type { SlaPolicyDraft, SlaPolicyRowErrors } from '../types';

const parseHours = (value: string) => {
  if (!value.trim()) {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    return null;
  }
  return parsed;
};

export const AdminSlaPoliciesContainer = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const token = useAuthStore(state => state.token);

  const [editingPriority, setEditingPriority] = useState<Priority | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<Priority, SlaPolicyDraft>>>({});
  const [errors, setErrors] = useState<Partial<Record<Priority, SlaPolicyRowErrors | null>>>({});
  const [pendingSwitchPriority, setPendingSwitchPriority] = useState<Priority | null>(null);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [savingPriority, setSavingPriority] = useState<Priority | null>(null);
  const [forceAccessDenied, setForceAccessDenied] = useState(false);

  const policiesQuery = useSlaPoliciesQuery();
  const updateMutation = useUpdateSlaPolicyMutation();

  const policies = useMemo(() => policiesQuery.data ?? [], [policiesQuery.data]);

  const policyByPriority = useMemo(() => {
    const map = new Map<Priority, typeof policies[number]>();
    policies.forEach(policy => {
      map.set(policy.priority, policy);
    });
    return map;
  }, [policies]);

  const error = policiesQuery.error;
  const errorMessage =
    error instanceof ApiError ? error.message : error ? 'Unable to load policies.' : null;

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view SLA policies."
        lowContrast
      />
    );
  }

  if (forceAccessDenied || (error instanceof ApiError && error.status === 403)) {
    return (
      <AccessDeniedState
        title="Access denied"
        subtitle="You do not have access to SLA policies."
        backLabel="Back"
        onBack={() => navigate('/')}
      />
    );
  }

  const initializeDraft = (priority: Priority) => {
    const policy = policyByPriority.get(priority);
    if (!policy) {
      return null;
    }
    const draft: SlaPolicyDraft = {
      response_hours: String(policy.response_hours),
      resolution_hours: String(policy.resolution_hours),
    };
    setDrafts(prev => ({ ...prev, [priority]: draft }));
    setErrors(prev => ({ ...prev, [priority]: null }));
    return draft;
  };

  const handleEdit = (priority: Priority) => {
    if (editingPriority && editingPriority !== priority) {
      setPendingSwitchPriority(priority);
      setIsDiscardOpen(true);
      return;
    }
    const draft = initializeDraft(priority);
    if (!draft) {
      setErrors(prev => ({ ...prev, [priority]: { row: 'Policy not found.' } }));
      return;
    }
    setEditingPriority(priority);
  };

  const handleCancel = () => {
    if (!editingPriority) {
      return;
    }
    setEditingPriority(null);
    setErrors(prev => ({ ...prev, [editingPriority]: null }));
  };

  const handleDraftChange = (
    priority: Priority,
    field: keyof SlaPolicyDraft,
    value: string
  ) => {
    setDrafts(prev => ({
      ...prev,
      [priority]: {
        ...(prev[priority] ?? { response_hours: '', resolution_hours: '' }),
        [field]: value,
      },
    }));
  };

  const handleSave = (priority: Priority) => {
    const draft = drafts[priority];
    if (!draft) {
      setErrors(prev => ({ ...prev, [priority]: { row: 'Missing draft values.' } }));
      return;
    }

    const responseHours = parseHours(draft.response_hours);
    const resolutionHours = parseHours(draft.resolution_hours);
    const nextErrors: SlaPolicyRowErrors = {};

    if (responseHours === null || responseHours < 1) {
      nextErrors.response = 'Enter a whole number of at least 1.';
    }
    if (resolutionHours === null || resolutionHours < 1) {
      nextErrors.resolution = 'Enter a whole number of at least 1.';
    }
    if (
      responseHours !== null &&
      resolutionHours !== null &&
      responseHours > resolutionHours
    ) {
      nextErrors.response = 'Response hours must be less than or equal to resolution hours.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(prev => ({ ...prev, [priority]: nextErrors }));
      return;
    }

    setSavingPriority(priority);
    updateMutation.mutate(
      {
        priority,
        payload: {
          response_hours: responseHours as number,
          resolution_hours: resolutionHours as number,
        },
      },
      {
        onSuccess: () => {
          setSavingPriority(null);
          setEditingPriority(null);
          setErrors(prev => ({ ...prev, [priority]: null }));
        },
        onError: err => {
          setSavingPriority(null);
          if (err instanceof ApiError) {
            if (err.status === 403) {
              setForceAccessDenied(true);
              return;
            }
            if (err.status === 404) {
              setErrors(prev => ({
                ...prev,
                [priority]: { row: 'Policy not found. Refresh and try again.' },
              }));
              queryClient.invalidateQueries({ queryKey: ['slaPolicies'] });
              return;
            }
            if (err.status === 422 && err.detail && typeof err.detail === 'object') {
              const fields = (err.detail as { fields?: Record<string, string> }).fields;
              setErrors(prev => ({
                ...prev,
                [priority]: {
                  response: fields?.response_hours,
                  resolution: fields?.resolution_hours,
                },
              }));
              return;
            }
          }
          setErrors(prev => ({ ...prev, [priority]: { row: 'Unable to save changes.' } }));
        },
      }
    );
  };

  const handleDiscardConfirm = () => {
    if (editingPriority) {
      setErrors(prev => ({ ...prev, [editingPriority]: null }));
    }
    setIsDiscardOpen(false);

    const nextPriority = pendingSwitchPriority;
    setPendingSwitchPriority(null);

    if (nextPriority) {
      const draft = initializeDraft(nextPriority);
      if (draft) {
        setEditingPriority(nextPriority);
      } else {
        setEditingPriority(null);
        setErrors(prev => ({ ...prev, [nextPriority]: { row: 'Policy not found.' } }));
      }
    } else {
      setEditingPriority(null);
    }
  };

  const handleDiscardCancel = () => {
    setIsDiscardOpen(false);
    setPendingSwitchPriority(null);
  };

  return (
    <AdminSlaPoliciesView
      policies={policies}
      isLoading={policiesQuery.isLoading}
      error={errorMessage}
      editingPriority={editingPriority}
      drafts={drafts}
      errors={errors}
      savingPriority={savingPriority}
      isDiscardOpen={isDiscardOpen}
      onEdit={handleEdit}
      onCancel={handleCancel}
      onDraftChange={handleDraftChange}
      onSave={handleSave}
      onDiscardConfirm={handleDiscardConfirm}
      onDiscardCancel={handleDiscardCancel}
    />
  );
};
