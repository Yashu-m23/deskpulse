import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import type { ApiError } from '@/api/http';
import type { TicketStatus } from '@/api/types';
import { InlineNotification } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import { AccessDeniedState } from '@/features/employee-tickets/components';

import { AgentTicketDetailView } from '../components';
import {
  useTicketMessageMutation,
  useTicketMessagesQuery,
  useTicketQuery,
  useTicketStatusMutation,
} from '../hooks';
import type { TicketStatusOption } from '../types';

const STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: [],
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['AWAITING_USER', 'RESOLVED'],
  AWAITING_USER: ['IN_PROGRESS', 'RESOLVED'],
  RESOLVED: [],
  CLOSED: [],
};

const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  AWAITING_USER: 'Awaiting user',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const AgentTicketDetailContainer = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { ticketId } = useParams();
  const userId = useAuthStore(state => state.userId);
  const parsedTicketId = Number(ticketId);
  const validTicketId = Number.isFinite(parsedTicketId) ? parsedTicketId : undefined;
  const { data: ticket, isLoading, error } = useTicketQuery(validTicketId);
  const messagesQuery = useTicketMessagesQuery(validTicketId);
  const messageMutation = useTicketMessageMutation(validTicketId);
  const statusMutation = useTicketStatusMutation(validTicketId);
  const [replyValue, setReplyValue] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [internalNoteChecked, setInternalNoteChecked] = useState(false);
  const [statusOverride, setStatusOverride] = useState<TicketStatus | null>(null);

  const apiError = error as ApiError | null;

  const statusOptions = useMemo<TicketStatusOption[]>(() => {
    if (!ticket) {
      return [];
    }
    const allowed = STATUS_TRANSITIONS[ticket.status] ?? [];
    return allowed.map(value => ({ value, label: STATUS_LABELS[value] }));
  }, [ticket]);

  const selectedStatus = statusOverride ?? ticket?.status ?? 'ASSIGNED';
  const isUpdateDisabled = !ticket || selectedStatus === ticket.status;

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
    return <AccessDeniedState onBack={() => navigate('/agent/tickets')} />;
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
        is_internal_note: internalNoteChecked,
      });
      setReplyValue('');
      setInternalNoteChecked(false);
      await queryClient.invalidateQueries({ queryKey: ['ticketMessages', parsedTicketId] });
    } catch {
      setSubmitError('Unable to send update. Please try again.');
    }
  };

  const handleStatusUpdate = async () => {
    if (!ticket || selectedStatus === ticket.status) {
      return;
    }
    setStatusError(null);
    try {
      await statusMutation.mutateAsync({ status: selectedStatus });
      setStatusOverride(null);
      await queryClient.invalidateQueries({ queryKey: ['agentTickets'] });
      await queryClient.invalidateQueries({ queryKey: ['ticket', parsedTicketId] });
      await queryClient.invalidateQueries({ queryKey: ['ticketMessages', parsedTicketId] });
    } catch {
      setStatusError('Unable to update status. Please try again.');
    }
  };

  return (
    <AgentTicketDetailView
      ticket={ticket}
      messages={messagesQuery.data?.items ?? []}
      isLoading={isLoading || messagesQuery.isLoading}
      error={apiError ? 'Unable to load ticket details.' : null}
      onBack={() => navigate('/agent/tickets')}
      replyValue={replyValue}
      onReplyChange={setReplyValue}
      onReplySubmit={handleReplySubmit}
      isSubmitting={messageMutation.isPending}
      submitError={submitError}
      internalNoteChecked={internalNoteChecked}
      onInternalNoteChange={setInternalNoteChecked}
      statusOptions={statusOptions}
      selectedStatus={selectedStatus}
      onStatusChange={setStatusOverride}
      onStatusUpdate={handleStatusUpdate}
      isUpdatingStatus={statusMutation.isPending}
      statusError={statusError}
      isUpdateDisabled={isUpdateDisabled}
    />
  );
};
