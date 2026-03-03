import type { ElementType } from 'react';
import { Tag as CarbonTag, type TagProps as CarbonTagProps } from '@carbon/react';

export type TagProps = CarbonTagProps<ElementType>;

export const Tag = (props: TagProps) => <CarbonTag {...props} />;
