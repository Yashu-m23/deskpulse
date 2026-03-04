import { DataTableSkeleton, InlineNotification } from '@/design-system';
import { EmptyState } from '@/features/employee-tickets/components';

import type { Priority } from '@/api/types';
import type { SlaPolicyDraft, SlaPolicyRow, SlaPolicyRowErrors } from '../types';
import { DiscardChangesModal } from './DiscardChangesModal';
import { SlaPoliciesTable } from './SlaPoliciesTable';

import './AdminSlaPoliciesView.scss';

interface AdminSlaPoliciesViewProps {
  policies: SlaPolicyRow[];
  isLoading: boolean;
  error?: string | null;
  editingPriority: Priority | null;
  drafts: Partial<Record<Priority, SlaPolicyDraft>>;
  errors: Partial<Record<Priority, SlaPolicyRowErrors | null>>;
  savingPriority: Priority | null;
  isDiscardOpen: boolean;
  onEdit: (priority: Priority) => void;
  onCancel: () => void;
  onDraftChange: (priority: Priority, field: keyof SlaPolicyDraft, value: string) => void;
  onSave: (priority: Priority) => void;
  onDiscardConfirm: () => void;
  onDiscardCancel: () => void;
}

export const AdminSlaPoliciesView = ({
  policies,
  isLoading,
  error,
  editingPriority,
  drafts,
  errors,
  savingPriority,
  isDiscardOpen,
  onEdit,
  onCancel,
  onDraftChange,
  onSave,
  onDiscardConfirm,
  onDiscardCancel,
}: AdminSlaPoliciesViewProps) => (
  <div className="admin-sla">
    <div className="admin-sla__header">
      <div>
        <p className="admin-sla__eyebrow">IT Admin</p>
        <h1>SLA policies</h1>
        <p className="admin-sla__subtitle">
          Configure response and resolution targets by priority.
        </p>
      </div>
    </div>

    {error ? (
      <InlineNotification
        kind="error"
        title="Unable to load SLA policies"
        subtitle={error}
        lowContrast
      />
    ) : null}

    {!error && !isLoading && policies.length === 0 ? (
      <EmptyState
        title="No SLA policies found"
        description="Contact support to seed default SLA policies."
      />
    ) : null}

    {isLoading ? <DataTableSkeleton columnCount={4} rowCount={4} /> : null}

    {!isLoading && policies.length > 0 ? (
      <SlaPoliciesTable
        policies={policies}
        editingPriority={editingPriority}
        drafts={drafts}
        errors={errors}
        savingPriority={savingPriority}
        onEdit={onEdit}
        onCancel={onCancel}
        onDraftChange={onDraftChange}
        onSave={onSave}
      />
    ) : null}

    <DiscardChangesModal
      open={isDiscardOpen}
      onConfirm={onDiscardConfirm}
      onCancel={onDiscardCancel}
    />
  </div>
);
