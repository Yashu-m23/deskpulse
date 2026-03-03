import {
  InlineNotification as CarbonInlineNotification,
  type InlineNotificationProps as CarbonInlineNotificationProps,
} from '@carbon/react';

export type InlineNotificationProps = CarbonInlineNotificationProps;

export const InlineNotification = (props: InlineNotificationProps) => (
  <CarbonInlineNotification {...props} />
);
