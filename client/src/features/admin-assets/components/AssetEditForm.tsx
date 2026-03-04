import { Button, Dropdown, InlineLoading, InlineNotification, TextInput } from '@/design-system';
import type { AssetStatus, AssetType } from '@/api/types';

import './AssetEditForm.scss';

interface Option<T> {
  label: string;
  value: T;
}

interface AssetEditFormProps {
  type: AssetType;
  brand: string;
  model: string;
  serialNumber: string;
  status: AssetStatus;
  isSubmitting: boolean;
  error?: string | null;
  canRetire: boolean;
  onChange: (field: 'type' | 'brand' | 'model' | 'serialNumber', value: string | AssetType) => void;
  onSave: () => void;
  onRetire: () => void;
}

const typeOptions: Option<AssetType>[] = [
  { label: 'Laptop', value: 'LAPTOP' },
  { label: 'Monitor', value: 'MONITOR' },
  { label: 'Peripheral', value: 'PERIPHERAL' },
];

export const AssetEditForm = ({
  type,
  brand,
  model,
  serialNumber,
  status,
  isSubmitting,
  error,
  canRetire,
  onChange,
  onSave,
  onRetire,
}: AssetEditFormProps) => (
  <div className="asset-edit-form">
    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to update asset"
        subtitle={error}
        lowContrast
      />
    ) : null}
    <Dropdown
      id="asset-edit-type"
      titleText="Type"
      label="Select type"
      items={typeOptions}
      selectedItem={typeOptions.find(option => option.value === type) ?? typeOptions[0]}
      itemToString={item => (item ? item.label : '')}
      onChange={({ selectedItem }) =>
        onChange('type', (selectedItem as Option<AssetType>)?.value ?? 'LAPTOP')
      }
    />
    <TextInput
      id="asset-edit-brand"
      labelText="Brand"
      value={brand}
      onChange={event => onChange('brand', event.currentTarget.value)}
    />
    <TextInput
      id="asset-edit-model"
      labelText="Model"
      value={model}
      onChange={event => onChange('model', event.currentTarget.value)}
    />
    <TextInput
      id="asset-edit-serial"
      labelText="Serial number"
      value={serialNumber}
      onChange={event => onChange('serialNumber', event.currentTarget.value)}
    />
    <div className="asset-edit-form__actions">
      <Button kind="secondary" onClick={onSave} disabled={isSubmitting}>
        {isSubmitting ? <InlineLoading description="Saving" /> : 'Save changes'}
      </Button>
      {status !== 'RETIRED' ? (
        <Button kind="danger" onClick={onRetire} disabled={!canRetire || isSubmitting}>
          Retire asset
        </Button>
      ) : null}
    </div>
    {!canRetire && status !== 'RETIRED' ? (
      <p className="asset-edit-form__hint">
        Retire is disabled while the asset has an active assignment.
      </p>
    ) : null}
  </div>
);
