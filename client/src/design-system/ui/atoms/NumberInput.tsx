import {
  NumberInput as CarbonNumberInput,
  type NumberInputProps as CarbonNumberInputProps,
} from '@carbon/react';

export type NumberInputProps = CarbonNumberInputProps;

export const NumberInput = (props: NumberInputProps) => <CarbonNumberInput {...props} />;
