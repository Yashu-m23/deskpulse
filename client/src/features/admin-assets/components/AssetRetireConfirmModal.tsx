import {
  Button,
  ComposedModal,
  InlineLoading,
  InlineNotification,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from '@/design-system';

import './AssetRetireConfirmModal.scss';

interface AssetRetireConfirmModalProps {
  open: boolean;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const AssetRetireConfirmModal = ({
  open,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: AssetRetireConfirmModalProps) => (
  <ComposedModal open={open} onClose={onClose} size="sm" aria-label="Retire asset">
    <ModalHeader title="Retire asset" />
    <ModalBody>
      <div className="asset-retire-modal__body">
        {error ? (
          <InlineNotification
            kind="error"
            title="Unable to retire"
            subtitle={error}
            lowContrast
          />
        ) : null}
        <p>This action cannot be undone. Retire this asset?</p>
      </div>
    </ModalBody>
    <ModalFooter>
      <Button kind="secondary" onClick={onClose} disabled={isSubmitting}>
        Cancel
      </Button>
      <Button kind="danger" onClick={onConfirm} disabled={isSubmitting}>
        {isSubmitting ? <InlineLoading description="Retiring" /> : 'Retire'}
      </Button>
    </ModalFooter>
  </ComposedModal>
);
