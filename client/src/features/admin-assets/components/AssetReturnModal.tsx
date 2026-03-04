import {
  Button,
  ComposedModal,
  InlineLoading,
  InlineNotification,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from '@/design-system';

import './AssetReturnModal.scss';

interface AssetReturnModalProps {
  open: boolean;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onReturn: () => void;
}

export const AssetReturnModal = ({
  open,
  isSubmitting,
  error,
  onClose,
  onReturn,
}: AssetReturnModalProps) => (
  <ComposedModal open={open} onClose={onClose} size="sm" aria-label="Return asset">
    <ModalHeader title="Return asset" />
    <ModalBody>
      <div className="asset-return-modal__body">
        {error ? (
          <InlineNotification
            kind="error"
            title="Unable to return"
            subtitle={error}
            lowContrast
          />
        ) : null}
        <p>Mark this asset as returned and available for reassignment.</p>
      </div>
    </ModalBody>
    <ModalFooter>
      <Button kind="secondary" onClick={onClose} disabled={isSubmitting}>
        Cancel
      </Button>
      <Button kind="primary" onClick={onReturn} disabled={isSubmitting}>
        {isSubmitting ? <InlineLoading description="Returning" /> : 'Return'}
      </Button>
    </ModalFooter>
  </ComposedModal>
);
