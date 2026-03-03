import {
  DataTableSkeleton as CarbonDataTableSkeleton,
  type DataTableSkeletonProps as CarbonDataTableSkeletonProps,
} from '@carbon/react';

export type DataTableSkeletonProps = CarbonDataTableSkeletonProps;

export const DataTableSkeleton = (props: DataTableSkeletonProps) => (
  <CarbonDataTableSkeleton {...props} />
);
