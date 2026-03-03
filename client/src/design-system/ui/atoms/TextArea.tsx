import {
  TextArea as CarbonTextArea,
  type TextAreaProps as CarbonTextAreaProps,
} from '@carbon/react';

export type TextAreaProps = CarbonTextAreaProps;

export const TextArea = (props: TextAreaProps) => <CarbonTextArea {...props} />;
