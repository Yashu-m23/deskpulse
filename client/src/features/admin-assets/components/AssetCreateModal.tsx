import { useMemo, useState } from 'react';

import {
  Button,
  ComposedModal,
  Dropdown,
  InlineLoading,
  InlineNotification,
  ModalBody,
  ModalFooter,
  ModalHeader,
  TextInput,
} from '@/design-system';
import type { AssetStatus, AssetType } from '@/api/types';

import './AssetCreateModal.scss';

interface AssetCreateModalProps {
  open: boolean;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (payload: {
    asset_tag: string;
    type: AssetType;
    brand: string;
    model: string;
    serial_number: string;
    status: AssetStatus;
  }) => void;
}

interface Option<T> {
  label: string;
  value: T;
}

const typeOptions: Option<AssetType>[] = [
  { label: 'Laptop', value: 'LAPTOP' },
  { label: 'Monitor', value: 'MONITOR' },
  { label: 'Peripheral', value: 'PERIPHERAL' },
];

const statusOptions: Option<AssetStatus>[] = [
  { label: 'Available', value: 'AVAILABLE' },
  { label: 'Retired', value: 'RETIRED' },
];

export const AssetCreateModal = ({
  open,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: AssetCreateModalProps) => {
  const [assetTag, setAssetTag] = useState('');
  const [type, setType] = useState<AssetType>('LAPTOP');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [status, setStatus] = useState<AssetStatus>('AVAILABLE');

  const isDisabled = useMemo(
    () =>
      !assetTag.trim() ||
      !brand.trim() ||
      !model.trim() ||
      !serialNumber.trim() ||
      isSubmitting,
    [assetTag, brand, model, serialNumber, isSubmitting]
  );

  const resetForm = () => {
    setAssetTag('');
    setType('LAPTOP');
    setBrand('');
    setModel('');
    setSerialNumber('');
    setStatus('AVAILABLE');
  };

  const handleSubmit = () => {
    onSubmit({
      asset_tag: assetTag.trim(),
      type,
      brand: brand.trim(),
      model: model.trim(),
      serial_number: serialNumber.trim(),
      status,
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <ComposedModal open={open} onClose={handleClose} size="sm" aria-label="Create asset">
      <ModalHeader title="Create asset" />
      <ModalBody>
        <div className="asset-create-modal__form">
          {error ? (
            <InlineNotification
              kind="error"
              title="Unable to create asset"
              subtitle={error}
              lowContrast
            />
          ) : null}
          <TextInput
            id="asset-create-tag"
            labelText="Asset tag"
            value={assetTag}
            onChange={event => setAssetTag(event.currentTarget.value)}
            placeholder="AST-0001"
          />
          <Dropdown
            id="asset-create-type"
            titleText="Type"
            label="Select type"
            items={typeOptions}
            selectedItem={typeOptions.find(option => option.value === type) ?? typeOptions[0]}
            itemToString={item => (item ? item.label : '')}
            onChange={({ selectedItem }) =>
              setType((selectedItem as Option<AssetType>)?.value ?? 'LAPTOP')
            }
          />
          <TextInput
            id="asset-create-brand"
            labelText="Brand"
            value={brand}
            onChange={event => setBrand(event.currentTarget.value)}
          />
          <TextInput
            id="asset-create-model"
            labelText="Model"
            value={model}
            onChange={event => setModel(event.currentTarget.value)}
          />
          <TextInput
            id="asset-create-serial"
            labelText="Serial number"
            value={serialNumber}
            onChange={event => setSerialNumber(event.currentTarget.value)}
          />
          <Dropdown
            id="asset-create-status"
            titleText="Status"
            label="Select status"
            items={statusOptions}
            selectedItem={statusOptions.find(option => option.value === status) ?? statusOptions[0]}
            itemToString={item => (item ? item.label : '')}
            onChange={({ selectedItem }) =>
              setStatus((selectedItem as Option<AssetStatus>)?.value ?? 'AVAILABLE')
            }
          />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button kind="secondary" onClick={handleClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button kind="primary" onClick={handleSubmit} disabled={isDisabled}>
          {isSubmitting ? <InlineLoading description="Creating" /> : 'Create'}
        </Button>
      </ModalFooter>
    </ComposedModal>
  );
};
