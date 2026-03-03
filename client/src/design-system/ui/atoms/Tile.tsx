import { Tile as CarbonTile, type TileProps as CarbonTileProps } from '@carbon/react';

export type TileProps = CarbonTileProps;

export const Tile = (props: TileProps) => <CarbonTile {...props} />;
