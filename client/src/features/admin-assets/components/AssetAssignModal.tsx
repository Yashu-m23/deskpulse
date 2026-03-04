import {
  Button,
  ComboBox,
  ComposedModal,
  InlineLoading,
  InlineNotification,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from '@/design-system';
import type { UserRead } from '../types';

import './AssetAssignModal.scss';

interface AssetAssignModalProps {
  open: boolean;
  isSubmitting: boolean;
  error?: string | null;
  ownerQuery: string;
  ownerOptions: UserRead[];
  selectedOwner: UserRead | null;
  currentOwner: UserRead | null;
  isOwnerLoading: boolean;
  onOwnerQueryChange: (value: string) => void;
  onOwnerSelect: (user: UserRead | null) => void;
  onClose: () => void;
  onAssign: () => void;
}

export const AssetAssignModal = ({
  open,
  isSubmitting,
  error,
  ownerQuery,
  ownerOptions,
  selectedOwner,
  currentOwner,
  isOwnerLoading,
  onOwnerQueryChange,
  onOwnerSelect,
  onClose,
  onAssign,
}: AssetAssignModalProps) => {
  const isSameOwner =
    Boolean(currentOwner && selectedOwner) && currentOwner?.id === selectedOwner?.id;
  const isDisabled = !selectedOwner || isSubmitting || isSameOwner;

  return (
    <ComposedModal open={open} onClose={onClose} size="sm" aria-label="Assign asset">
      <ModalHeader title="Assign asset" />
      <ModalBody>
        <div className="asset-assign-modal__body">
          {error ? (
            <InlineNotification
              kind="error"
              title="Unable to assign"
              subtitle={error}
              lowContrast
            />
          ) : null}
          {currentOwner ? (
            <p className="asset-assign-modal__current">
              Current owner: {currentOwner.first_name} {currentOwner.last_name}
            </p>
          ) : null}
          <ComboBox
            id="asset-assign-user"
            titleText="Assign to"
            placeholder="Search users"
            items={ownerOptions}
            itemToString={item =>
              item ? `${item.first_name} ${item.last_name} (${item.employee_id})` : ''
            }
            shouldFilterItem={() => true}
            onInputChange={value => onOwnerQueryChange(value ?? '')}
            onChange={({ selectedItem }) => onOwnerSelect(selectedItem as UserRead | null)}
            selectedItem={selectedOwner}
          />
          {isOwnerLoading ? <InlineLoading description="Searching users" /> : null}
          {isSameOwner ? (
            <p className="asset-assign-modal__helper">
              This asset is already assigned to the selected user.
            </p>
          ) : null}
          {ownerQuery.trim().length < 2 ? (
            <p className="asset-assign-modal__hint">Type at least 2 characters to search.</p>
          ) : null}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button kind="secondary" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button kind="primary" onClick={onAssign} disabled={isDisabled}>
          {isSubmitting ? <InlineLoading description="Assigning" /> : 'Assign'}
        </Button>
      </ModalFooter>
    </ComposedModal>
  );
};
