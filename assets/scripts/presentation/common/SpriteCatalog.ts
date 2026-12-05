import { assertNever } from '../../common/types/AssertNever';
import {
  SuperTileType,
  TileColor,
  TileKind,
  TileModel,
} from '../../common/types/TileTypes';

const { ccclass, property } = cc._decorator;

const SUPER_BURST_COLOR = new cc.Color(255, 224, 102, 255);

const NORMAL_BURST_COLORS: Readonly<Record<TileColor, cc.Color>> = {
  [TileColor.Blue]: new cc.Color(62, 185, 255, 255),
  [TileColor.Green]: new cc.Color(98, 232, 82, 255),
  [TileColor.Purple]: new cc.Color(225, 86, 235, 255),
  [TileColor.Red]: new cc.Color(255, 78, 98, 255),
  [TileColor.Yellow]: new cc.Color(255, 206, 56, 255),
};

@ccclass
export class SpriteCatalog extends cc.Component {
  @property(cc.SpriteFrame)
  public blockBlue: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public blockGreen: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public blockPurple: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public blockRed: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public blockYellow: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public superRowRocket: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public superColRocket: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public superRadiusBomb: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public superFullBoardBomb: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public whitePixel: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public glowCircle: cc.SpriteFrame | null = null;

  @property(cc.SpriteFrame)
  public shockwaveRing: cc.SpriteFrame | null = null;

  @property(cc.TTFFont)
  public gameFont: cc.TTFFont | null = null;

  public getTileSprite(tile: TileModel): cc.SpriteFrame | null {
    return tile.kind === TileKind.Super
      ? this.getSuperTileSprite(tile.superType)
      : this.getNormalTileSprite(tile.color);
  }

  public getNormalTileSprite(color: TileColor): cc.SpriteFrame | null {
    switch (color) {
      case TileColor.Blue:
        return this.blockBlue;
      case TileColor.Green:
        return this.blockGreen;
      case TileColor.Purple:
        return this.blockPurple;
      case TileColor.Red:
        return this.blockRed;
      case TileColor.Yellow:
        return this.blockYellow;
      default:
        return assertNever(color);
    }
  }

  public getSuperTileSprite(superType: SuperTileType): cc.SpriteFrame | null {
    switch (superType) {
      case SuperTileType.RowRocket:
        return this.superRowRocket;
      case SuperTileType.ColRocket:
        return this.superColRocket;
      case SuperTileType.RadiusBomb:
        return this.superRadiusBomb;
      case SuperTileType.FullBoardBomb:
        return this.superFullBoardBomb;
      default:
        return assertNever(superType);
    }
  }

  public getTileBurstColor(tile: TileModel): cc.Color {
    return tile.kind === TileKind.Super
      ? SUPER_BURST_COLOR
      : NORMAL_BURST_COLORS[tile.color];
  }
}
