import { useMemo } from 'react';
import { Modal } from '@carbon/react';
import { Dropdown, InlineNotification } from '@/design-system';

import type { AgentOption, TeamAgent } from '../types';

import './LeadReassignModal.scss';

interface LeadReassignModalProps {
  isOpen: boolean;
  agents: TeamAgent[];
  currentAgentId?: number | null;
  selectedAgentId?: number | null;
  isLoadingAgents: boolean;
  onSelectAgent: (agentId: number | null) => void;
  onSubmit: () => void;
  onClose: () => void;
  isSubmitting: boolean;
  error?: string | null;
  successMessage?: string | null;
}

export const LeadReassignModal = ({
  isOpen,
  agents,
  currentAgentId,
  selectedAgentId,
  isLoadingAgents,
  onSelectAgent,
  onSubmit,
  onClose,
  isSubmitting,
  error,
  successMessage,
}: LeadReassignModalProps) => {
  const agentOptions: AgentOption[] = useMemo(
    () =>
      agents.map(agent => ({
        id: agent.id,
        label: `${agent.first_name} ${agent.last_name} (${agent.employee_id})`,
        value: agent.id,
        employeeId: agent.employee_id,
      })),
    [agents]
  );

  const selectedOption = agentOptions.find(option => option.value === selectedAgentId);

  return (
    <Modal
      open={isOpen}
      modalHeading="Reassign ticket"
      primaryButtonText={isSubmitting ? 'Reassigning...' : 'Reassign'}
      secondaryButtonText="Cancel"
      onRequestClose={onClose}
      onRequestSubmit={onSubmit}
      primaryButtonDisabled={
        isSubmitting ||
        isLoadingAgents ||
        !selectedAgentId ||
        selectedAgentId === currentAgentId
      }
    >
      <div className="lead-reassign-modal">
        <p className="lead-reassign-modal__current">
          Current assignee:{' '}
          <span>
            {currentAgentId
              ? agentOptions.find(option => option.value === currentAgentId)?.label ??
                `Agent #${currentAgentId}`
              : 'Unassigned'}
          </span>
        </p>

        <Dropdown
          id="lead-reassign-agent"
          titleText="Assign to"
          label={isLoadingAgents ? 'Loading agents...' : 'Choose agent'}
          items={agentOptions}
          itemToString={item => (item ? item.label : '')}
          selectedItem={selectedOption}
          onChange={({ selectedItem }) =>
            onSelectAgent((selectedItem as AgentOption | undefined)?.value ?? null)
          }
          disabled={isLoadingAgents}
        />

        {!isLoadingAgents && agentOptions.length === 0 ? (
          <InlineNotification
            kind="info"
            title="No agents available"
            subtitle="Add active support agents to this team to enable reassignment."
            lowContrast
          />
        ) : null}

        {error ? (
          <InlineNotification
            kind="error"
            title="Unable to reassign"
            subtitle={error}
            lowContrast
          />
        ) : null}

        {successMessage ? (
          <InlineNotification
            kind="success"
            title="Reassigned"
            subtitle={successMessage}
            lowContrast
          />
        ) : null}
      </div>
    </Modal>
  );
};
