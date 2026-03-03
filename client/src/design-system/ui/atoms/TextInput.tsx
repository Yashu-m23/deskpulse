import {
  TextInput as CarbonTextInput,
  type TextInputProps as CarbonTextInputProps,
} from '@carbon/react';

export type TextInputProps = CarbonTextInputProps;

export const TextInput = (props: TextInputProps) => <CarbonTextInput {...props} />;
