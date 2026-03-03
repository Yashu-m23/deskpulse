import { Button, Checkbox, InlineNotification, TextArea } from '@/design-system';

import './TicketMessageComposer.scss';

interface TicketMessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  error?: string | null;
  showInternalToggle?: boolean;
  internalNoteChecked?: boolean;
  onInternalNoteChange?: (checked: boolean) => void;
  submitLabel?: string;
}

export const TicketMessageComposer = ({
  value,
  onChange,
  onSubmit,
  isSubmitting,
  error,
  showInternalToggle = false,
  internalNoteChecked = false,
  onInternalNoteChange,
  submitLabel = 'Send reply',
}: TicketMessageComposerProps) => (
  <div className="ticket-composer">
    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to send message"
        subtitle={error}
        lowContrast
      />
    ) : null}
    <TextArea
      id="ticket-reply"
      labelText="Add a reply"
      value={value}
      onChange={event => onChange(event.target.value)}
      placeholder="Share updates or follow-up questions."
    />
    {showInternalToggle ? (
      <div className="ticket-composer__internal">
        <Checkbox
          id="ticket-internal-note"
          labelText="Internal note (not visible to requester)"
          checked={internalNoteChecked}
          onChange={(_, { checked }) => onInternalNoteChange?.(Boolean(checked))}
        />
        <p className="ticket-composer__helper">
          Internal notes don't count as a requester reply.
        </p>
      </div>
    ) : null}
    <div className="ticket-composer__actions">
      <Button onClick={onSubmit} disabled={isSubmitting || !value.trim()}>
        {isSubmitting ? 'Sending...' : submitLabel}
      </Button>
    </div>
  </div>
);
