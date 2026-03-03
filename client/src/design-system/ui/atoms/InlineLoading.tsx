import {
  InlineLoading as CarbonInlineLoading,
  type InlineLoadingProps as CarbonInlineLoadingProps,
} from '@carbon/react';

export type InlineLoadingProps = CarbonInlineLoadingProps;

export const InlineLoading = (props: InlineLoadingProps) => <CarbonInlineLoading {...props} />;
