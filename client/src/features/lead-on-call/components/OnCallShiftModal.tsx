import {
  Modal,
  DatePicker,
  DatePickerInput,
  TimePicker,
  TimePickerSelect,
  SelectItem,
} from '@carbon/react';
import { Dropdown, InlineNotification } from '@/design-system';

import type { TeamAgent } from '../types';

import './OnCallShiftModal.scss';

interface OnCallShiftModalProps {
  isOpen: boolean;
  title: string;
  primaryLabel: string;
  agents: TeamAgent[];
  selectedAgentId: number | null;
  startDate: Date | null;
  startTime: string;
  endDate: Date | null;
  endTime: string;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: () => void;
  onAgentChange: (agentId: number | null) => void;
  onStartDateChange: (date: Date | null) => void;
  onStartTimeChange: (value: string) => void;
  onEndDateChange: (date: Date | null) => void;
  onEndTimeChange: (value: string) => void;
}

export const OnCallShiftModal = ({
  isOpen,
  title,
  primaryLabel,
  agents,
  selectedAgentId,
  startDate,
  startTime,
  endDate,
  endTime,
  isSubmitting,
  error,
  onClose,
  onSubmit,
  onAgentChange,
  onStartDateChange,
  onStartTimeChange,
  onEndDateChange,
  onEndTimeChange,
}: OnCallShiftModalProps) => (
  <Modal
    open={isOpen}
    modalHeading={title}
    primaryButtonText={isSubmitting ? 'Saving...' : primaryLabel}
    secondaryButtonText="Cancel"
    onRequestClose={onClose}
    onRequestSubmit={onSubmit}
    primaryButtonDisabled={
      isSubmitting || !selectedAgentId || !startDate || !startTime || !endDate || !endTime
    }
  >
    <div className="on-call-shift-modal">
      <Dropdown
        id="on-call-agent"
        titleText="Agent"
        label="Select agent"
        items={agents.map(agent => ({
          id: agent.id,
          label: `${agent.first_name} ${agent.last_name} (${agent.employee_id})`,
          value: agent.id,
        }))}
        itemToString={item => (item ? item.label : '')}
        selectedItem={agents
          .map(agent => ({
            id: agent.id,
            label: `${agent.first_name} ${agent.last_name} (${agent.employee_id})`,
            value: agent.id,
          }))
          .find(option => option.value === selectedAgentId)}
        onChange={({ selectedItem }) =>
          onAgentChange((selectedItem as { value: number } | undefined)?.value ?? null)
        }
      />

      <div className="on-call-shift-modal__row">
        <div className="on-call-shift-modal__field">
          <DatePicker
            datePickerType="single"
            value={startDate ?? undefined}
            onChange={dates => onStartDateChange((dates?.[0] as Date) ?? null)}
          >
            <DatePickerInput
              id="on-call-start-date"
              labelText="Start date"
              placeholder="mm/dd/yyyy"
            />
          </DatePicker>
          <TimePicker
            id="on-call-start-time"
            labelText="Start time"
            value={startTime}
            onChange={event => onStartTimeChange(event.target.value)}
          >
            <TimePickerSelect id="on-call-start-timezone" aria-label="Time zone">
              <SelectItem value="local" text="Local" />
            </TimePickerSelect>
          </TimePicker>
        </div>

        <div className="on-call-shift-modal__field">
          <DatePicker
            datePickerType="single"
            value={endDate ?? undefined}
            onChange={dates => onEndDateChange((dates?.[0] as Date) ?? null)}
          >
            <DatePickerInput id="on-call-end-date" labelText="End date" placeholder="mm/dd/yyyy" />
          </DatePicker>
          <TimePicker
            id="on-call-end-time"
            labelText="End time"
            value={endTime}
            onChange={event => onEndTimeChange(event.target.value)}
          >
            <TimePickerSelect id="on-call-end-timezone" aria-label="Time zone">
              <SelectItem value="local" text="Local" />
            </TimePickerSelect>
          </TimePicker>
        </div>
      </div>

      {error ? (
        <InlineNotification kind="error" title="Unable to save" subtitle={error} lowContrast />
      ) : null}
    </div>
  </Modal>
);
