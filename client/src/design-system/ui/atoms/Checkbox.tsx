import {
  Checkbox as CarbonCheckbox,
  type CheckboxProps as CarbonCheckboxProps,
} from '@carbon/react';

export type CheckboxProps = CarbonCheckboxProps;

export const Checkbox = (props: CheckboxProps) => <CarbonCheckbox {...props} />;
