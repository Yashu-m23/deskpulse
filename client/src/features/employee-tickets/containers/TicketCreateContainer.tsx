import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type { ApiError } from '@/api/http';
import type { Category } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';

import { TicketCreateView } from '../components';
import type { KbAckDetail, TicketCreateFormValues } from '../types';
import { useDebouncedValue, useKbSuggestQuery, useTicketCreateMutation } from '../hooks';

const CATEGORY_OPTIONS: { id: string; label: string; value: Category }[] = [
  { id: 'HARDWARE', label: 'Hardware', value: 'HARDWARE' },
  { id: 'SOFTWARE', label: 'Software', value: 'SOFTWARE' },
  { id: 'NETWORK', label: 'Network', value: 'NETWORK' },
  { id: 'ACCESS', label: 'Access Request', value: 'ACCESS' },
];

const isKbAckDetail = (detail: unknown): detail is KbAckDetail => {
  if (!detail || typeof detail !== 'object') {
    return false;
  }
  return 'requires_kb_ack' in detail && 'kb_suggestions' in detail;
};

export const TicketCreateContainer = () => {
  const navigate = useNavigate();
  const employeeId = useAuthStore(state => state.employeeId);
  const [values, setValues] = useState<TicketCreateFormValues>({
    subject: '',
    category: 'HARDWARE',
    description: '',
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof TicketCreateFormValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [kbAckRequired, setKbAckRequired] = useState(false);
  const [kbAckChecked, setKbAckChecked] = useState(false);
  const [kbAckMessage, setKbAckMessage] = useState<string | null>(null);
  const [kbAckSuggestions, setKbAckSuggestions] = useState([] as KbAckDetail['kb_suggestions']);

  const debouncedSubject = useDebouncedValue(values.subject, 400);
  const suggestionsQuery = useKbSuggestQuery(debouncedSubject, values.category);
  const createMutation = useTicketCreateMutation();

  const suggestions = kbAckRequired ? kbAckSuggestions : (suggestionsQuery.data?.items ?? []);

  const shouldShowSuggestions =
    kbAckRequired || debouncedSubject.trim().length >= 3 || suggestionsQuery.isLoading;

  const kbTitle = kbAckRequired ? 'KB acknowledgement required' : 'Suggested articles';
  const kbSubtitle = kbAckRequired
    ? (kbAckMessage ?? 'Please review these articles before submitting your ticket.')
    : 'These articles might resolve your issue faster.';

  const kbAckLabel = kbAckRequired
    ? suggestions.length > 0
      ? 'I reviewed these suggestions'
      : 'Proceed anyway'
    : undefined;

  const updateField = (field: keyof TicketCreateFormValues, value: string) => {
    setValues(prev => ({ ...prev, [field]: value }));
    setFieldErrors(prev => ({ ...prev, [field]: undefined }));
    setFormError(null);
    if (field === 'subject' || field === 'category') {
      setKbAckRequired(false);
      setKbAckChecked(false);
      setKbAckSuggestions([]);
      setKbAckMessage(null);
    }
  };

  const handleCategoryChange = (category: Category) => {
    updateField('category', category);
  };

  const handleAckChange = (checked: boolean) => {
    setKbAckChecked(checked);
    if (checked) {
      setFormError(null);
    }
  };

  const validate = () => {
    const errors: Partial<Record<keyof TicketCreateFormValues, string>> = {};
    if (!values.subject.trim()) {
      errors.subject = 'Subject is required.';
    }
    if (!values.description.trim()) {
      errors.description = 'Description is required.';
    }
    if (!values.category) {
      errors.category = 'Category is required.';
    }
    if (!employeeId) {
      setFormError('Employee profile is not available yet. Please retry in a moment.');
    }
    if (kbAckRequired && !kbAckChecked) {
      setFormError('Please acknowledge the KB suggestions to proceed.');
    }
    setFieldErrors(errors);
    return (
      Object.keys(errors).length === 0 && Boolean(employeeId) && (!kbAckRequired || kbAckChecked)
    );
  };

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async event => {
    event.preventDefault();
    if (!validate() || !employeeId) {
      return;
    }

    setFormError(null);
    try {
      const ticket = await createMutation.mutateAsync({
        employee_id: employeeId,
        category: values.category,
        subject: values.subject.trim(),
        description: values.description.trim(),
        kb_acknowledged: kbAckRequired ? kbAckChecked : false,
      });
      navigate(`/employee/tickets/${ticket.id}`);
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError?.status === 409 && isKbAckDetail(apiError.detail)) {
        setKbAckRequired(true);
        setKbAckSuggestions(apiError.detail.kb_suggestions ?? []);
        setKbAckMessage(apiError.detail.message ?? 'KB review required before submitting.');
        setFormError('Please acknowledge the KB suggestions to proceed.');
        return;
      }
      setFormError('Something went wrong while creating this ticket.');
    }
  };

  const suggestionError = useMemo(() => {
    if (!suggestionsQuery.error) {
      return null;
    }
    return 'Suggestions are temporarily unavailable.';
  }, [suggestionsQuery.error]);

  return (
    <TicketCreateView
      values={values}
      categoryOptions={CATEGORY_OPTIONS}
      onChange={updateField}
      onCategoryChange={handleCategoryChange}
      onSubmit={handleSubmit}
      isSubmitting={createMutation.isPending}
      error={formError}
      fieldErrors={fieldErrors}
      suggestions={shouldShowSuggestions ? suggestions : []}
      suggestionsLoading={shouldShowSuggestions ? suggestionsQuery.isLoading : false}
      suggestionsError={suggestionError}
      showSuggestions={shouldShowSuggestions}
      kbTitle={kbTitle}
      kbSubtitle={kbSubtitle}
      kbAckLabel={kbAckLabel}
      kbAckChecked={kbAckChecked}
      onAckChange={kbAckRequired ? handleAckChange : undefined}
      onBack={() => navigate('/employee/tickets')}
    />
  );
};
