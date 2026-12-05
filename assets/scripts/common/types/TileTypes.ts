export type TileId = number;

export enum TileColor {
  Blue = 'blue',
  Green = 'green',
  Purple = 'purple',
  Red = 'red',
  Yellow = 'yellow',
}

export enum SuperTileType {
  RowRocket = 'row_rocket',
  ColRocket = 'col_rocket',
  RadiusBomb = 'radius_bomb',
  FullBoardBomb = 'full_board_bomb',
}

export enum TileKind {
  Normal = 'normal',
  Super = 'super',
}

export interface NormalTileModel {
  readonly id: TileId;
  readonly kind: TileKind.Normal;
  readonly color: TileColor;
}

export interface SuperTileModel {
  readonly id: TileId;
  readonly kind: TileKind.Super;
  readonly superType: SuperTileType;
}

export type TileModel = NormalTileModel | SuperTileModel;
