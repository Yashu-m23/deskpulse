import { Button, InlineNotification, TextArea } from '@/design-system';

import './TicketMessageComposer.scss';

interface TicketMessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  error?: string | null;
}

export const TicketMessageComposer = ({
  value,
  onChange,
  onSubmit,
  isSubmitting,
  error,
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
    <div className="ticket-composer__actions">
      <Button onClick={onSubmit} disabled={isSubmitting || !value.trim()}>
        {isSubmitting ? 'Sending...' : 'Send reply'}
      </Button>
    </div>
  </div>
);
