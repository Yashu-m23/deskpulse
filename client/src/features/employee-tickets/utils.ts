export const formatDateTime = (value?: string | null) => {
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

export const formatRelativeTime = (targetIso?: string | null) => {
  if (!targetIso) {
    return '—';
  }
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) {
    return '—';
  }
  const diffMs = target - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);
  const absMinutes = Math.abs(diffMinutes);
  if (absMinutes < 60) {
    return `${diffMinutes}m`;
  }
  const hours = Math.trunc(diffMinutes / 60);
  const minutes = Math.abs(diffMinutes % 60);
  if (minutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${minutes}m`;
};
