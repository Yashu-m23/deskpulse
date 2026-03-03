import {
  PasswordInput as CarbonPasswordInput,
  type PasswordInputProps as CarbonPasswordInputProps,
} from '@carbon/react';

export type PasswordInputProps = CarbonPasswordInputProps;

export const PasswordInput = (props: PasswordInputProps) => <CarbonPasswordInput {...props} />;
