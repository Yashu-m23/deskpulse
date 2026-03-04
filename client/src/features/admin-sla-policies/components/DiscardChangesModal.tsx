import { Button, ComposedModal, ModalBody, ModalFooter, ModalHeader } from '@/design-system';

import './DiscardChangesModal.scss';

interface DiscardChangesModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DiscardChangesModal = ({ open, onConfirm, onCancel }: DiscardChangesModalProps) => (
  <ComposedModal
    open={open}
    onClose={onCancel}
    size="sm"
    aria-label="Discard changes"
    className="admin-sla-discard"
  >
    <ModalHeader title="Discard changes?" />
    <ModalBody>
      <p>Your edits have not been saved. Discard changes and edit another policy?</p>
    </ModalBody>
    <ModalFooter>
      <Button kind="secondary" onClick={onCancel}>
        Keep editing
      </Button>
      <Button kind="danger" onClick={onConfirm}>
        Discard
      </Button>
    </ModalFooter>
  </ComposedModal>
);
