import {
  Dropdown as CarbonDropdown,
  type DropdownProps as CarbonDropdownProps,
} from '@carbon/react';

export type DropdownProps<T extends object> = CarbonDropdownProps<T>;

export const Dropdown = <T extends object>(props: DropdownProps<T>) => (
  <CarbonDropdown {...props} />
);
