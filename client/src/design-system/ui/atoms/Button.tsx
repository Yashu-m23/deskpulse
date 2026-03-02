import { Button as CarbonButton, type ButtonProps as CarbonButtonProps } from '@carbon/react';

export type ButtonProps = CarbonButtonProps<'button'>;

export const Button = ({ children, ...props }: ButtonProps) => (
  <CarbonButton {...props}>{children}</CarbonButton>
);
