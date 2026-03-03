import { Tag as CarbonTag, type TagProps as CarbonTagProps } from '@carbon/react';

export type TagProps = CarbonTagProps;

export const Tag = (props: TagProps) => <CarbonTag {...props} />;
