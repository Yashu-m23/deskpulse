import {
  Pagination as CarbonPagination,
  type PaginationProps as CarbonPaginationProps,
} from '@carbon/react';

export type PaginationProps = CarbonPaginationProps;

export const Pagination = (props: PaginationProps) => <CarbonPagination {...props} />;
