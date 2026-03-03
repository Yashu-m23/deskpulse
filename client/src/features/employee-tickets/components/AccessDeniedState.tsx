import { Button, InlineNotification } from '@/design-system';

import './AccessDeniedState.scss';

interface AccessDeniedStateProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
}

export const AccessDeniedState = ({
  title = 'Access denied',
  subtitle = 'You do not have access to this ticket.',
  onBack,
}: AccessDeniedStateProps) => (
  <div className="access-denied-state">
    <InlineNotification
      kind="error"
      title={title}
      subtitle={subtitle}
      hideCloseButton
      lowContrast
    />
    {onBack ? (
      <Button kind="ghost" onClick={onBack} size="sm">
        Back to tickets
      </Button>
    ) : null}
  </div>
);
