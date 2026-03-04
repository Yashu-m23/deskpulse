import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import type { ApiError } from '@/api/http';
import { InlineNotification } from '@/design-system';
import { AccessDeniedState } from '@/features/employee-tickets/components';

import { SatisfactionSurveyView } from '../components';
import { useSatisfactionTicketQuery, useSubmitSatisfactionMutation } from '../hooks';

const MAX_COMMENT_LENGTH = 500;

export const SatisfactionSurveyContainer = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { ticketId } = useParams();
  const parsedTicketId = Number(ticketId);
  const validTicketId = Number.isFinite(parsedTicketId) ? parsedTicketId : undefined;

  const { data: ticket, isLoading, error } = useSatisfactionTicketQuery(validTicketId);
  const mutation = useSubmitSatisfactionMutation(validTicketId ?? 0);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  const apiError = error as ApiError | null;

  const eligibilityMessage = useMemo(() => {
    if (!ticket) {
      return null;
    }
    if (ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED') {
      return 'Satisfaction surveys are available once your ticket is resolved or closed.';
    }
    return null;
  }, [ticket]);

  const isFormDisabled = Boolean(
    eligibilityMessage || alreadySubmitted || submitSuccess || mutation.isPending
  );

  if (!validTicketId) {
    return (
      <InlineNotification
        kind="error"
        title="Invalid ticket"
        subtitle="Ticket ID is not valid."
        lowContrast
      />
    );
  }

  if (apiError?.status === 403) {
    return <AccessDeniedState onBack={() => navigate('/employee/tickets')} />;
  }

  if (apiError?.status === 404) {
    return (
      <InlineNotification
        kind="error"
        title="Ticket not found"
        subtitle="This ticket could not be found."
        lowContrast
      />
    );
  }

  const handleSubmit = async () => {
    if (!validTicketId || rating < 1 || isFormDisabled) {
      return;
    }
    setSubmitError(null);
    try {
      await mutation.mutateAsync({
        rating,
        comment: comment.trim() ? comment.trim() : null,
      });
      setSubmitSuccess(true);
      await queryClient.invalidateQueries({ queryKey: ['ticket', validTicketId] });
    } catch (err) {
      const submitApiError = err as ApiError;
      if (submitApiError?.status === 409) {
        setAlreadySubmitted(true);
        setSubmitError('Survey already submitted for this ticket.');
        return;
      }
      if (submitApiError?.status === 400) {
        setSubmitError('Ticket must be resolved or closed to submit satisfaction.');
        return;
      }
      setSubmitError('Unable to submit survey. Please try again.');
    }
  };

  return (
    <SatisfactionSurveyView
      ticket={ticket}
      isLoading={isLoading}
      error={apiError ? 'Unable to load ticket details.' : null}
      rating={rating}
      comment={comment}
      onRatingChange={setRating}
      onCommentChange={value => setComment(value.slice(0, MAX_COMMENT_LENGTH))}
      onSubmit={handleSubmit}
      isSubmitting={mutation.isPending}
      submitError={submitError}
      submitSuccess={submitSuccess}
      isFormDisabled={isFormDisabled}
      eligibilityMessage={eligibilityMessage}
      onBack={() => navigate(`/employee/tickets/${validTicketId}`)}
      maxCommentLength={MAX_COMMENT_LENGTH}
    />
  );
};
