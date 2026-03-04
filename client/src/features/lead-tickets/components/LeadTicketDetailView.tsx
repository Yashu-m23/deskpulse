import { Button, InlineLoading, InlineNotification } from '@/design-system';

import type { TeamAgent, TicketMessageRead, TicketRead } from '../types';
import { TicketHeader, TicketMessageThread } from '@/features/employee-tickets/components';

import { LeadReassignModal } from './LeadReassignModal';

import './LeadTicketDetailView.scss';

interface LeadTicketDetailViewProps {
  ticket?: TicketRead | null;
  messages: TicketMessageRead[];
  isLoading: boolean;
  error?: string | null;
  onBack: () => void;
  onOpenReassign: () => void;
  isReassignOpen: boolean;
  onCloseReassign: () => void;
  agentList: TeamAgent[];
  currentAgentId?: number | null;
  selectedAgentId?: number | null;
  isLoadingAgents: boolean;
  onSelectAgent: (agentId: number | null) => void;
  onSubmitReassign: () => void;
  isSubmittingReassign: boolean;
  reassignError?: string | null;
  reassignSuccess?: string | null;
}

export const LeadTicketDetailView = ({
  ticket,
  messages,
  isLoading,
  error,
  onBack,
  onOpenReassign,
  isReassignOpen,
  onCloseReassign,
  agentList,
  currentAgentId,
  selectedAgentId,
  isLoadingAgents,
  onSelectAgent,
  onSubmitReassign,
  isSubmittingReassign,
  reassignError,
  reassignSuccess,
}: LeadTicketDetailViewProps) => {
  if (isLoading && !ticket) {
    return <InlineLoading status="active" description="Loading ticket" />;
  }

  if (error) {
    return (
      <InlineNotification kind="error" title="Unable to load ticket" subtitle={error} lowContrast />
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <div className="lead-ticket-detail">
      <TicketHeader ticket={ticket} onBack={onBack} />

      <section className="lead-ticket-detail__section">
        <div>
          <h2>Requester</h2>
          <p className="lead-ticket-detail__requester">
            {ticket.requester_name
              ? `${ticket.requester_name}${
                  ticket.requester_employee_id ? ` (${ticket.requester_employee_id})` : ''
                }`
              : `Employee #${ticket.requester_id}`}
          </p>
        </div>
        <Button kind="secondary" onClick={onOpenReassign}>
          Reassign ticket
        </Button>
      </section>

      {reassignSuccess ? (
        <InlineNotification
          kind="success"
          title="Assignment updated"
          subtitle={reassignSuccess}
          lowContrast
        />
      ) : null}

      <section className="lead-ticket-detail__section">
        <h2>Conversation</h2>
        <TicketMessageThread messages={messages} showInternalNotes internalNoteLabel="Internal note" />
      </section>

      <LeadReassignModal
        isOpen={isReassignOpen}
        agents={agentList}
        currentAgentId={currentAgentId}
        selectedAgentId={selectedAgentId}
        isLoadingAgents={isLoadingAgents}
        onSelectAgent={onSelectAgent}
        onSubmit={onSubmitReassign}
        onClose={onCloseReassign}
        isSubmitting={isSubmittingReassign}
        error={reassignError}
        successMessage={reassignSuccess}
      />
    </div>
  );
};
