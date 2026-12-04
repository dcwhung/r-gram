/*
 * 撥嘅弧線預覽：每行寫乜同每格嘅樣（純函數；T-140；Functional Spec D163；設計稿第 24 版 swipeRowLabel()、
 * swipeRowIcon()、swipeArcPreview()）。第 j 行 = 而家嗰首上下第 j 首（j 正 = 下面）；目標行喺 side（下一首 = 下面 1，
 * 上一首、重頭播起 = 上面 −1），撥嘅時候成組向反方向移 p 行，過咗門檻目標行正正喺中心。
 * 字款、半徑、行距、字級同弧線歌單一樣（arc、list）。
 */
import type { TrackRow } from '../../app/heldTracksView';
import type { PlaySequence } from '../../playback/playbackController';
import type { SkipStep } from '../../playback/skipTarget';
import { polar } from '../../stage/geometry';
import type { SkipPreviewLayout, StageLayout } from '../../stage/layouts';
import type { SkipDrag } from './skipMotion';

/** 碟心正左面 = 中心位置 */
const FOCUS_DEG = 180;
/** 離中心半行之內用粗字（設計稿 near > 0.5 → 700） */
const BOLD_ABOVE = 0.5;
/** icon 盒 = 字級 × iconCap × 2（48 格入面線條佔中間 24） */
const ICON_BOX_PER_CAP = 2;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

/** 目標行喺中心嘅邊面：下一首 = 下面（1），上一首、重頭播起 = 上面（−1） */
export const skipSide = (step: SkipStep): 1 | -1 => step;

export interface SkipRowLabel {
    /** 歌號；重頭播起 = null */
    number: string | null;
    title: string;
}

export interface SkipLabels {
    rows: readonly TrackRow[];
    /** 顯示嘅歌名（截短咗，useArcTitles） */
    titles: readonly string[];
    /** 而家嗰首 */
    index: number;
    drag: SkipDrag;
    /** 「重頭播起」（i18n） */
    restartText: string;
    /** 隨機（T-141）：真正嘅播放次序；冇 = 專輯次序 */
    sequence?: PlaySequence;
}

const NONE = -1;

/**
 * 第 j 行係 rows 第幾行（設計稿第 24 版補一 swipeSeqIndex()）：順序／重覆 = 專輯次序（index + j）；
 * 隨機 = 上面歷史（j = −1 係啱啱播過嗰首）、下面隨機隊列（j = 1 係下一首）；冇 = NONE
 */
const neighbourAt = ({ rows, index, sequence }: SkipLabels, j: number): number => {
    if (j === 0 || !sequence) return index + j;
    const id = j < 0 ? sequence.history[sequence.history.length + j] : sequence.upcoming[j - 1];
    return id === undefined ? NONE : rows.findIndex((row) => row.id === id);
};

const labelAt = ({ rows, titles }: SkipLabels, at: number): SkipRowLabel | null => {
    const row = rows[at];
    return row ? { number: row.number, title: titles[at] ?? row.title } : null;
};

/**
 * 第 j 行寫乜：目標行 = 真正嘅目標（隨機、跳過未有音檔都啱；重頭播起冇歌號）；
 * 目標唔係隔籬嗰首時，嗰邊再遠嘅行唔畫（唔會誤導）；冇嗰首 = null
 */
export const skipRowLabel = (labels: SkipLabels, j: number): SkipRowLabel | null => {
    const { rows, drag, restartText } = labels;
    const side = skipSide(drag.step);
    const { target } = drag;
    const targetAt =
        target.kind === 'track' ? rows.findIndex((row) => row.id === target.trackId) : NONE;
    if (j === side)
        return target.kind === 'restart'
            ? { number: null, title: restartText }
            : labelAt(labels, targetAt);
    if (Math.sign(j) === side && (targetAt === NONE || targetAt !== neighbourAt(labels, side)))
        return null;
    return labelAt(labels, neighbourAt(labels, j));
};

/** 預覽幾光：撥咗 1 ÷ showRate 行之內淡入；換歌前 fade 淡走 */
export const skipShow = (p: number, fade: number, preview: SkipPreviewLayout): number =>
    clamp01(p * preview.showRate) * fade;

/** 目標行 icon 嘅光暗：開始拖 iconFrom，過門檻 1 */
export const skipIconAlpha = (p: number, preview: SkipPreviewLayout): number =>
    lerp(preview.iconFrom, 1, clamp01(p));

export interface SkipRowPose {
    hidden: boolean;
    x: number;
    y: number;
    size: number;
    numberSize: number;
    /** 有歌號時歌名嘅 x（冇歌號 = x） */
    titleX: number;
    bold: boolean;
    /** 字嘅 fill-opacity */
    alpha: number;
    icon: { cx: number; cy: number; size: number };
}

/** 第 j 行喺撥咗 p 時嘅位置、字級、光暗（同弧線歌單一樣嘅字款同排法） */
export const skipRowPose = (
    layout: StageLayout,
    j: number,
    side: 1 | -1,
    p: number,
    show: number,
): SkipRowPose => {
    const { skipPreview: preview, list, arc, disc } = layout;
    const k = j - side * clamp01(p);
    const distance = Math.abs(k);
    const near = clamp01(1 - distance);
    const point = polar(disc, arc.r, FOCUS_DEG - k * arc.stepDeg);
    const size = lerp(list.restSize, list.focusSize, near);
    const reach = clamp01(1 - distance / (preview.rows + preview.reach)) ** list.fade.power;
    const depth = reach * lerp(list.fade.rest, 1, near);
    const numberSize = size * list.number.scale;
    const box = size * preview.iconCap * ICON_BOX_PER_CAP;
    return {
        hidden: distance > preview.rows + preview.edge,
        x: point.x,
        y: point.y,
        size,
        numberSize,
        titleX: point.x + numberSize * list.number.gapEm + list.number.pad,
        bold: near > BOLD_ABOVE,
        alpha: Math.max(list.fade.min, depth) * preview.peak * show,
        icon: { cx: point.x - preview.iconGap - box * preview.iconLead, cy: point.y, size: box },
    };
};
