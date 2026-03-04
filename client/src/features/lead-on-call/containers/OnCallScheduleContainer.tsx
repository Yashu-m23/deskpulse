import { useMemo, useState } from 'react';

import { DataTableSkeleton, InlineNotification } from '@/design-system';
import { useAuthStore } from '@/stores/authStore';

import type { OnCallShiftRead } from '../types';
import { OnCallScheduleView, OnCallShiftModal } from '../components';
import { buildIsoFromLocal, toTimeString } from '../utils';
import {
  useCreateOnCallShiftMutation,
  useLeadAgentsQuery,
  useOnCallShiftsQuery,
  useUpdateOnCallShiftMutation,
} from '../hooks';

export const OnCallScheduleContainer = () => {
  const token = useAuthStore(state => state.token);
  const userId = useAuthStore(state => state.userId);

  const { data: shifts, isLoading, error } = useOnCallShiftsQuery();
  const { data: agents } = useLeadAgentsQuery();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<OnCallShiftRead | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useCreateOnCallShiftMutation();
  const updateMutation = useUpdateOnCallShiftMutation(editingShift?.id ?? null);

  const resetForm = () => {
    setEditingShift(null);
    setSelectedAgentId(null);
    setStartDate(null);
    setStartTime('');
    setEndDate(null);
    setEndTime('');
    setFormError(null);
  };

  const modalError = useMemo(() => {
    if (formError) {
      return formError;
    }
    if (createMutation.error || updateMutation.error) {
      return 'Unable to save on-call shift. Please review the time range.';
    }
    return null;
  }, [formError, createMutation.error, updateMutation.error]);

  if (!token) {
    return (
      <InlineNotification
        kind="error"
        title="Profile unavailable"
        subtitle="Please sign in again to manage on-call shifts."
        lowContrast
      />
    );
  }

  if (isLoading) {
    return <DataTableSkeleton columnCount={5} rowCount={6} />;
  }

  const handleSubmit = () => {
    const startsAt = buildIsoFromLocal(startDate, startTime);
    const endsAt = buildIsoFromLocal(endDate, endTime);
    if (!startsAt || !endsAt) {
      setFormError('Start and end times are required.');
      return;
    }
    if (new Date(startsAt).getTime() >= new Date(endsAt).getTime()) {
      setFormError('Start time must be before end time.');
      return;
    }
    if (!selectedAgentId) {
      setFormError('Please select an agent.');
      return;
    }

    setFormError(null);

    if (editingShift) {
      updateMutation.mutate(
        {
          agent_id: selectedAgentId,
          team_lead_id: userId ?? undefined,
          starts_at: startsAt,
          ends_at: endsAt,
        },
        {
          onSuccess: () => {
            setIsModalOpen(false);
            resetForm();
          },
        }
      );
      return;
    }

    createMutation.mutate(
      {
        agent_id: selectedAgentId,
        team_lead_id: userId ?? undefined,
        starts_at: startsAt,
        ends_at: endsAt,
      },
      {
        onSuccess: () => {
          setIsModalOpen(false);
          resetForm();
        },
      }
    );
  };

  return (
    <>
      <OnCallScheduleView
        shifts={shifts ?? []}
        agents={agents ?? []}
        error={error ? 'Unable to load on-call shifts right now.' : null}
        onCreate={() => {
          resetForm();
          setIsModalOpen(true);
        }}
        onEdit={shift => {
          const start = new Date(shift.starts_at);
          const end = new Date(shift.ends_at);
          setEditingShift(shift);
          setSelectedAgentId(shift.agent_id);
          setStartDate(Number.isNaN(start.getTime()) ? null : start);
          setEndDate(Number.isNaN(end.getTime()) ? null : end);
          setStartTime(toTimeString(shift.starts_at));
          setEndTime(toTimeString(shift.ends_at));
          setFormError(null);
          setIsModalOpen(true);
        }}
      />

      <OnCallShiftModal
        isOpen={isModalOpen}
        title={editingShift ? 'Edit on-call shift' : 'Add on-call shift'}
        primaryLabel={editingShift ? 'Save changes' : 'Create shift'}
        agents={agents ?? []}
        selectedAgentId={selectedAgentId}
        startDate={startDate}
        startTime={startTime}
        endDate={endDate}
        endTime={endTime}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        error={modalError}
        onClose={() => {
          setIsModalOpen(false);
          resetForm();
        }}
        onSubmit={handleSubmit}
        onAgentChange={setSelectedAgentId}
        onStartDateChange={setStartDate}
        onStartTimeChange={setStartTime}
        onEndDateChange={setEndDate}
        onEndTimeChange={setEndTime}
      />
    </>
  );
};
