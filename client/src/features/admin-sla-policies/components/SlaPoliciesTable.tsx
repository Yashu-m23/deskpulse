import type { SyntheticEvent } from 'react';

import { Button, DataTable, InlineLoading, NumberInput } from '@/design-system';
import { PriorityTag } from '@/features/employee-tickets/components/PriorityTag';

import type { Priority } from '@/api/types';
import type { SlaPolicyDraft, SlaPolicyRow, SlaPolicyRowErrors } from '../types';

import './SlaPoliciesTable.scss';

interface SlaPoliciesTableProps {
  policies: SlaPolicyRow[];
  editingPriority: Priority | null;
  drafts: Partial<Record<Priority, SlaPolicyDraft>>;
  errors: Partial<Record<Priority, SlaPolicyRowErrors | null>>;
  savingPriority: Priority | null;
  onEdit: (priority: Priority) => void;
  onCancel: () => void;
  onDraftChange: (priority: Priority, field: keyof SlaPolicyDraft, value: string) => void;
  onSave: (priority: Priority) => void;
}

const columns = [
  { key: 'priority', header: 'Priority', width: '10rem' },
  { key: 'response', header: 'Response hours' },
  { key: 'resolution', header: 'Resolution hours' },
  { key: 'actions', header: 'Actions', width: '14rem' },
];

const resolveInputValue = (value: string | undefined) => (value === undefined ? '' : value);

export const SlaPoliciesTable = ({
  policies,
  editingPriority,
  drafts,
  errors,
  savingPriority,
  onEdit,
  onCancel,
  onDraftChange,
  onSave,
}: SlaPoliciesTableProps) => {
  const rows = policies.map(policy => ({
    id: policy.priority,
    priority: policy.priority,
    response: policy.response_hours,
    resolution: policy.resolution_hours,
    actions: policy.priority,
  }));

  const handleNumberChange = (
    priority: Priority,
    field: keyof SlaPolicyDraft
  ) => (event: SyntheticEvent<HTMLElement>, data?: { value?: string | number }) => {
    const nextValue =
      data?.value !== undefined
        ? String(data.value)
        : (event?.target as HTMLInputElement | null)?.value ?? '';
    onDraftChange(priority, field, nextValue);
  };

  return (
    <DataTable
      columns={columns}
      rows={rows}
      renderCell={(row, column) => {
        const priority = row.priority as Priority;
        const isEditing = editingPriority === priority;
        const draft = drafts[priority];
        const rowErrors = errors[priority];

        if (column.key === 'priority') {
          return <PriorityTag priority={priority} />;
        }

        if (column.key === 'response') {
          return isEditing ? (
            <div className="sla-table__input">
              <NumberInput
                id={`sla-response-${priority}`}
                label="Response hours"
                hideLabel
                min={1}
                step={1}
                value={resolveInputValue(draft?.response_hours)}
                onChange={handleNumberChange(priority, 'response_hours')}
                invalid={Boolean(rowErrors?.response)}
                invalidText={rowErrors?.response}
              />
            </div>
          ) : (
            row.response ?? '-'
          );
        }

        if (column.key === 'resolution') {
          return isEditing ? (
            <div className="sla-table__input">
              <NumberInput
                id={`sla-resolution-${priority}`}
                label="Resolution hours"
                hideLabel
                min={1}
                step={1}
                value={resolveInputValue(draft?.resolution_hours)}
                onChange={handleNumberChange(priority, 'resolution_hours')}
                invalid={Boolean(rowErrors?.resolution)}
                invalidText={rowErrors?.resolution}
              />
              {rowErrors?.row ? (
                <div className="sla-table__row-error">{rowErrors.row}</div>
              ) : null}
            </div>
          ) : (
            row.resolution ?? '-'
          );
        }

        if (column.key === 'actions') {
          const isSaving = savingPriority === priority;
          return isEditing ? (
            <div className="sla-table__actions">
              <Button kind="secondary" size="sm" onClick={onCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button kind="primary" size="sm" onClick={() => onSave(priority)} disabled={isSaving}>
                Save
              </Button>
              {isSaving ? <InlineLoading description="Saving" /> : null}
            </div>
          ) : (
            <Button kind="ghost" size="sm" onClick={() => onEdit(priority)}>
              Edit
            </Button>
          );
        }

        return row[column.key] ?? null;
      }}
    />
  );
};
