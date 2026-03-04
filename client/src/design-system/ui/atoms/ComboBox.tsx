import {
  ComboBox as CarbonComboBox,
  type ComboBoxProps as CarbonComboBoxProps,
} from '@carbon/react';

export type ComboBoxProps<T extends object> = CarbonComboBoxProps<T>;

export const ComboBox = <T extends object>(props: ComboBoxProps<T>) => (
  <CarbonComboBox {...props} />
);
