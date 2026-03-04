import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import type { ApiError } from '@/api/http';
import { InlineNotification } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import { AccessDeniedState, TicketDetailView } from '../components';
import { useTicketMessagesQuery, useTicketMessageMutation, useTicketQuery } from '../hooks';
import { useTicketSatisfactionQuery } from '@/features/satisfaction/hooks';

export const TicketDetailContainer = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { ticketId } = useParams();
  const [replyValue, setReplyValue] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const userId = useAuthStore(state => state.userId);
  const parsedTicketId = Number(ticketId);
  const validTicketId = Number.isFinite(parsedTicketId) ? parsedTicketId : undefined;
  const { data: ticket, isLoading, error } = useTicketQuery(validTicketId);
  const satisfactionQuery = useTicketSatisfactionQuery(validTicketId);
  const messagesQuery = useTicketMessagesQuery(validTicketId);
  const messageMutation = useTicketMessageMutation(validTicketId);

  const apiError = error as ApiError | null;
  const satisfactionError = satisfactionQuery.error as ApiError | null;
  const satisfaction =
    satisfactionError?.status === 404 ? null : satisfactionQuery.data ?? null;
  const visibleMessages = useMemo(() => {
    const items = messagesQuery.data?.items ?? [];
    return items.filter(message => !message.is_internal_note);
  }, [messagesQuery.data?.items]);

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

  const handleReplySubmit = async () => {
    if (!userId || !replyValue.trim()) {
      return;
    }
    setSubmitError(null);
    try {
      await messageMutation.mutateAsync({
        sender_id: userId,
        message_body: replyValue.trim(),
        is_internal_note: false,
      });
      setReplyValue('');
      await queryClient.invalidateQueries({ queryKey: ['ticketMessages', parsedTicketId] });
    } catch {
      setSubmitError('Unable to send message. Please try again.');
    }
  };

  return (
    <TicketDetailView
      ticket={ticket}
      messages={visibleMessages}
      isLoading={isLoading || messagesQuery.isLoading || satisfactionQuery.isLoading}
      error={apiError ? 'Unable to load ticket details.' : null}
      onBack={() => navigate('/employee/tickets')}
      showRateSupport={ticket?.status === 'RESOLVED' || ticket?.status === 'CLOSED'}
      onRateSupport={() => navigate(`/employee/surveys/${parsedTicketId}`)}
      isRateDisabled={Boolean(satisfaction)}
      rateLabel={satisfaction ? 'Feedback submitted' : 'Rate support'}
      satisfaction={satisfaction}
      replyValue={replyValue}
      onReplyChange={setReplyValue}
      onReplySubmit={handleReplySubmit}
      isSubmitting={messageMutation.isPending}
      submitError={submitError}
    />
  );
};
