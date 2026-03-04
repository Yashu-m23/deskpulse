import { Button, ComposedModal, ModalBody, ModalFooter, ModalHeader } from '@/design-system';

import './UnsavedChangesModal.scss';

interface UnsavedChangesModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const UnsavedChangesModal = ({ open, onConfirm, onCancel }: UnsavedChangesModalProps) => (
  <ComposedModal open={open} onClose={onCancel} size="sm" aria-label="Discard changes">
    <ModalHeader title="Discard changes?" />
    <ModalBody>
      <p>Your edits have not been saved. Discard changes and leave this page?</p>
    </ModalBody>
    <ModalFooter>
      <Button kind="secondary" onClick={onCancel}>
        Stay
      </Button>
      <Button kind="danger" onClick={onConfirm}>
        Discard
      </Button>
    </ModalFooter>
  </ComposedModal>
);
