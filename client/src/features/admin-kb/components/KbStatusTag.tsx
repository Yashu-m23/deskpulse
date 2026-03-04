import { Tag } from '@/design-system';

export const KbStatusTag = ({ isPublished }: { isPublished: boolean }) => {
  const config = isPublished
    ? { label: 'Published', kind: 'green' as const }
    : { label: 'Draft', kind: 'gray' as const };
  return <Tag type={config.kind}>{config.label}</Tag>;
};
