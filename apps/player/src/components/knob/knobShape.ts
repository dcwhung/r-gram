/*
 * 旋鈕光圈、刻度同 ♥ 嘅形狀數字（設計稿第 18 版 knobScale()、favHeart()）；旋鈕身同指針見 skin/metalParts（第 25 版）。
 * 位置同大細喺幾何表（layout.knob、layout.scale）；呢度係畫法（線粗、顏色、比例）。
 */
import { FAVOURITES_GLOW } from '../../favourites/favouritesAlbum';

export const KNOB_SHAPE = {
    /** 轉碟中外圈著燈：離旋鈕邊幾遠、線粗 */
    glow: { gap: 9, width: 5 },
    /** 刻度線：每幾格一條長線、各種線粗（顏色同凸刻錯位見 skin/metalParts TICK_REAL） */
    ticks: { longEvery: 4, onWidth: 5, longWidth: 2.6, shortWidth: 1.6 },
    /** ♥：畫嘅大細（平時縮細到 scale.heart）、平時顏色、著燈光暈 */
    heart: {
        full: 38,
        color: '#3a3a3a',
        /** Favourites 碟嘅著燈色（設計稿 ALBUMS.favourites.glow；同左上心形共用，S-253） */
        lit: FAVOURITES_GLOW,
        haloExtra: 4,
        haloOpacity: 0.6,
    },
} as const;
