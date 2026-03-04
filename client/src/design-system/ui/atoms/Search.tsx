import {
  Search as CarbonSearch,
  type SearchProps as CarbonSearchProps,
} from '@carbon/react';

export type SearchProps = CarbonSearchProps;

export const Search = (props: SearchProps) => <CarbonSearch {...props} />;
