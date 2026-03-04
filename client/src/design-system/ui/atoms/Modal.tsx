import {
  Modal as CarbonModal,
  ComposedModal as CarbonComposedModal,
  ModalHeader as CarbonModalHeader,
  ModalBody as CarbonModalBody,
  ModalFooter as CarbonModalFooter,
  type ModalProps as CarbonModalProps,
} from '@carbon/react';

export type ModalProps = CarbonModalProps;

export const Modal = (props: ModalProps) => <CarbonModal {...props} />;

export const ComposedModal = CarbonComposedModal;
export const ModalHeader = CarbonModalHeader;
export const ModalBody = CarbonModalBody;
export const ModalFooter = CarbonModalFooter;
