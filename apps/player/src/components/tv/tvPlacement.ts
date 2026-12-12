/*
 * 成部電視喺舞台嘅擺位（純函數）。電視零件以機身左上做 (0, 0) 畫：
 * - 手機：成部機以 (tv.x, tv.y) 擺，唔縮
 * - 有 `tvFit`（Duo 闔上・直，設計稿 tvFit()）：電視喺 (tv.x, 0) 畫，再 translate(tvFit.x, tvFit.y) scale(tvFit.scale)
 * 兩種都貼底：高身畫面跟 `extraUnits` 向下移。
 */
import { hitSizeUnits } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';

export interface TvPlacement {
    /** 機身左上喺舞台嘅位（設計單位） */
    x: number;
    y: number;
    /** 電視座標 → 舞台座標嘅縮放 */
    scale: number;
}

const UNSCALED = 1;

export const tvPlacement = ({ tv, tvFit }: StageLayout, extraUnits = 0): TvPlacement =>
    tvFit
        ? { x: tvFit.x + tv.x * tvFit.scale, y: tvFit.y + extraUnits, scale: tvFit.scale }
        : { x: tv.x, y: tv.y + extraUnits, scale: UNSCALED };

/** SVG transform；冇縮放就淨係 translate（手機 markup 不變） */
export const tvTransform = ({ x, y, scale }: TvPlacement): string =>
    scale === UNSCALED ? `translate(${x} ${y})` : `translate(${x} ${y}) scale(${scale})`;

/**
 * 電視入面嘅 44pt 感應範圍（電視座標）：電視縮細咗就放大返，喺舞台上保持 44pt
 *（設計稿 realistic.js tvHit()：HIT ÷ 縮放）
 */
export const tvHitUnits = (layout: StageLayout): number =>
    hitSizeUnits(layout) / tvPlacement(layout).scale;
