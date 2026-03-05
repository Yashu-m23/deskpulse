export const formatLocalDateTime = (value?: string | null) => {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

export const getShiftStatus = (startsAt: string, endsAt: string, now: number) => {
  const startMs = new Date(startsAt).getTime();
  const endMs = new Date(endsAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return 'Unknown';
  }
  if (startMs <= now && now < endMs) {
    return 'Active';
  }
  if (now < startMs) {
    return 'Upcoming';
  }
  return 'Past';
};

export const buildIsoFromLocal = (date: Date | null, time: string | null) => {
  if (!date || !time) {
    return null;
  }
  const [hours, minutes] = time.split(':').map(part => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return null;
  }
  // DatePicker can supply a Date at UTC midnight; use UTC parts to preserve the chosen calendar day.
  const local = new Date(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    hours,
    minutes
  );
  if (Number.isNaN(local.getTime())) {
    return null;
  }
  return local.toISOString();
};

export const toTimeString = (iso: string | null) => {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};
