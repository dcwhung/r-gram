import type { HeldTracksLayout } from '../../stage/layouts';

/** 漸層由完全透明開始 */
const CLEAR = 0;

export const haloRef = (id: string) => `url(#${id}-halo)`;

/** 歌名 <text> 嘅白邊屬性（設計稿第 25 版 titleHalo()）：白邊喺字下面（paint-order），字外面見到一半 */
export const haloProps = (halo: HeldTracksLayout['halo'], id: string) => ({
    stroke: haloRef(id),
    strokeWidth: halo.width,
    strokeLinejoin: 'round' as const,
    paintOrder: 'stroke',
});

/**
 * 歌名白邊嘅漸層（設計稿第 25 版 gTitleHalo50；D179）：objectBoundingBox，所以每行跟自己歌名嘅闊度
 * 由左 alpha 0 漸變到右 halo.opacity。成欄（連淡出嘅行）共用一個；id 跟欄（useSvgId），唔放 SvgDefs
 */
export const TitleHalo = ({ id, halo }: { id: string; halo: HeldTracksLayout['halo'] }) => (
    <linearGradient id={`${id}-halo`} data-part="held-halo" gradientUnits="objectBoundingBox">
        <stop offset={0} stopColor={halo.colour} stopOpacity={CLEAR} />
        <stop offset={1} stopColor={halo.colour} stopOpacity={halo.opacity} />
    </linearGradient>
);

/**
 * 實色淡邊框（Duo 打開・橫分欄歌單欄第 `solidHaloFrom` 欄起；設計稿 GRID_SOLID_HALO：白、50%）：
 * 同 TitleHalo 一樣嘅顏色同透明度，但成條一樣（唔漸變），咁 `haloProps` 同 CSS 嘅 stroke-opacity 照用
 */
export const SolidHalo = ({ id, halo }: { id: string; halo: HeldTracksLayout['halo'] }) => (
    <linearGradient id={`${id}-halo`} data-part="held-solid-halo">
        <stop offset={0} stopColor={halo.colour} stopOpacity={halo.opacity} />
        <stop offset={1} stopColor={halo.colour} stopOpacity={halo.opacity} />
    </linearGradient>
);
