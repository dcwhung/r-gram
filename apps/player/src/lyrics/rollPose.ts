/*
 * 有時間標記嘅歌詞連續捲動：每句每格嘅樣（純函數；T-135；設計稿第 23 版 rollOpacity()、rollApply()）。
 * 座標以碟心做 0：句喺同碟同心嘅弧線上 polar(碟心, arc.r, 180 − u)（同第 22 版逐句排法一樣），u = 離框幾多度。
 * 光暗、大細、粗幼全部連續變：
 * - 一列句：粗（strong）同幼（plain）兩份交替，大細由 arc.other 到佢喺框入面嘅字級（scale）
 * - 多列句：框入面嘅幾列（strong）同框外嘅一列（plain）喺 roll.crossfade 之間交替
 * 光暗係每份自己嘅 fill-opacity（光暗 × 交替比例）：文字層一律唔用 opacity（T-133：WebKit 會剪中文字頂）
 */
import { polar } from '../stage/geometry';
import type { FadeRange, LyricFade, StageLayout } from '../stage/layouts';

/** 框嘅角度：碟心正左面 */
const FOCUS_DEG = 180;
const ORIGIN = { x: 0, y: 0 };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

/** 離框 distance 句嘅光暗：框入面 1，一句外 fade.near，再遠每句減 fade.step，最淡 fade.min（設計稿 rollOpacity()） */
export const rollAlpha = (distance: number, fade: LyricFade): number =>
    distance <= 1
        ? lerp(1, fade.near, distance)
        : Math.max(fade.min, fade.near - (distance - 1) * fade.step);

export interface RollPose {
    x: number;
    y: number;
    scale: number;
    /** 兩份各自嘅 fill-opacity */
    parts: { strong: number; plain: number };
    hidden: boolean;
}

/** 入框比例：一列句 = 1 − 距離；多列句 = 喺 crossfade 範圍入面由 0 到 1 */
const inFrame = (wrapped: boolean, distance: number, crossfade: FadeRange) =>
    wrapped
        ? clamp01((crossfade.to - distance) / (crossfade.to - crossfade.from))
        : clamp01(1 - distance);

export const rollPose = (
    line: { rows: readonly string[]; size: number },
    distance: number,
    angle: number,
    layout: StageLayout,
): RollPose => {
    const { arc, booklet } = layout;
    const { roll, arc: look } = booklet.lyrics;
    const wrapped = line.rows.length > 1;
    const near = inFrame(wrapped, distance, roll.crossfade);
    const alpha = rollAlpha(distance, look.fade);
    const scale = wrapped ? 1 : lerp(look.other, line.size, clamp01(1 - distance)) / line.size;
    const point = polar(ORIGIN, arc.r, FOCUS_DEG - angle);
    return {
        x: point.x,
        y: point.y,
        scale,
        parts: { strong: alpha * near, plain: alpha * (1 - near) },
        hidden: Math.abs(angle) > roll.visibleSteps * arc.stepDeg,
    };
};
