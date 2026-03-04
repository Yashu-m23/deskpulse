import { Toggle as CarbonToggle, type ToggleProps as CarbonToggleProps } from '@carbon/react';

export type ToggleProps = CarbonToggleProps;

export const Toggle = (props: ToggleProps) => <CarbonToggle {...props} />;
