import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { InlineNotification } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import type { TeamAgent } from '../types';
import { LeadTicketDetailView } from '../components';
import {
  useLeadAssignTicketMutation,
  useLeadAgentsQuery,
  useLeadTicketAssignmentsQuery,
  useLeadTicketMessagesQuery,
  useLeadTicketQuery,
} from '../hooks';

export const LeadTicketDetailContainer = () => {
  const navigate = useNavigate();
  const { ticketId } = useParams();
  const token = useAuthStore(state => state.token);

  const parsedId = Number(ticketId);
  const validTicketId = Number.isFinite(parsedId) ? parsedId : null;

  const { data: ticket, isLoading, error } = useLeadTicketQuery(validTicketId);
  const { data: messageData } = useLeadTicketMessagesQuery(validTicketId);
  const assignmentsQuery = useLeadTicketAssignmentsQuery(validTicketId);

  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [reassignSuccess, setReassignSuccess] = useState<string | null>(null);

  const agentsQuery = useLeadAgentsQuery(isReassignOpen);

  const assignMutation = useLeadAssignTicketMutation(validTicketId);

  const agentList: TeamAgent[] = agentsQuery.data ?? [];

  const reassignError = useMemo(() => {
    if (assignMutation.error) {
      return 'Unable to reassign this ticket right now.';
    }
    if (agentsQuery.error) {
      return 'Unable to load team agents.';
    }
    return null;
  }, [assignMutation.error, agentsQuery.error]);

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to view this ticket."
        lowContrast
      />
    );
  }

  const handleReassignSubmit = () => {
    if (!selectedAgentId) {
      return;
    }
    assignMutation.mutate(selectedAgentId, {
      onSuccess: () => {
        setReassignSuccess('Ticket reassigned successfully.');
        setIsReassignOpen(false);
      },
    });
  };

  return (
    <LeadTicketDetailView
      ticket={ticket}
      messages={messageData?.items ?? []}
      isLoading={isLoading}
      error={error ? 'Unable to load this ticket right now.' : null}
      onBack={() => navigate('/lead/tickets')}
      onOpenReassign={() => {
        setReassignSuccess(null);
        setSelectedAgentId(ticket?.assigned_agent_id ?? null);
        setIsReassignOpen(true);
      }}
      isReassignOpen={isReassignOpen}
      onCloseReassign={() => setIsReassignOpen(false)}
      agentList={agentList}
      currentAgentId={ticket?.assigned_agent_id ?? null}
      selectedAgentId={selectedAgentId}
      isLoadingAgents={agentsQuery.isLoading}
      onSelectAgent={setSelectedAgentId}
      onSubmitReassign={handleReassignSubmit}
      isSubmittingReassign={assignMutation.isPending}
      reassignError={reassignError}
      reassignSuccess={reassignSuccess}
      assignmentHistory={assignmentsQuery.data?.items ?? []}
      isLoadingAssignments={assignmentsQuery.isLoading}
      assignmentError={assignmentsQuery.error ? 'Unable to load assignment history.' : null}
    />
  );
};
