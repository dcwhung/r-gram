/*
 * 有時間標記嘅歌詞連續捲動：每格嘅樣（純函數；T-135、T-138；設計稿第 23 版補三 rollOpacity()、rollApply()）。
 * - 光暗、大細、粗幼按「離框幾多項」（d）計，一句嘅幾列一齊變：粗（strong）同幼（plain）兩份按 near = 1 − d 交替，
 *   大細由 arc.other 到 arc.now（字用 arc.now 畫，scale 縮）
 * - 位置按「離框幾多格」（k）計：每列喺同碟同心嘅弧線上 polar(碟心, arc.r, 180 − k × stepDeg)，座標以碟心做 0
 * 光暗係每份自己嘅 fill-opacity（光暗 × 交替比例）：文字層一律唔用 opacity（T-133：WebKit 會剪中文字頂）
 */
import { polar } from '../stage/geometry';
import type { LyricFade, RollLyricsLayout, StageLayout } from '../stage/layouts';
import { clamp01, lerp } from '../utils/math';

/** 框嘅角度：碟心正左面 */
const FOCUS_DEG = 180;
const ORIGIN = { x: 0, y: 0 };

/**
 * 離框 distance 項嘅光暗：框入面 1，一項外 fade.near，再遠每項減 fade.step，最淡 fade.min（設計稿 rollOpacity()）；
 * 框上面（`above`）最淡 fade.farAbove（Duo 打開・橫歌書 lyricOpacity()，W-130；冇 = fade.min）
 */
export const rollAlpha = (distance: number, fade: LyricFade, above = false): number => {
    const floor = above ? (fade.farAbove ?? fade.min) : fade.min;
    return distance <= 1
        ? lerp(1, fade.near, distance)
        : Math.max(floor, fade.near - (distance - 1) * fade.step);
};

export interface RollLook {
    scale: number;
    /** 粗、幼兩份各自嘅 fill-opacity */
    strong: number;
    plain: number;
}

/** 一句（佢全部列）離框 distance 項時嘅樣；`above` = 喺框上面 */
export const rollLook = (distance: number, layout: StageLayout, above = false): RollLook => {
    const { arc } = layout.booklet.lyrics;
    const near = clamp01(1 - distance);
    const alpha = rollAlpha(distance, arc.fade, above);
    return {
        scale: lerp(arc.other, arc.now, near) / arc.now,
        strong: alpha * near,
        plain: alpha * (1 - near),
    };
};

export interface RollRowPoint {
    x: number;
    y: number;
    /** 離框超過 roll.rows（冇 = 上下各 roll.visibleSteps）格唔畫 */
    hidden: boolean;
}

/** 框上下各見幾多格：roll.rows（Duo 打開・橫歌書上 4 下 3）；冇 = 上下各 visibleSteps（手機） */
const shownRows = ({ visibleSteps, rows }: RollLyricsLayout) =>
    rows ?? { above: visibleSteps, below: visibleSteps };

/** 離框 offset 格（正 = 框下面）嗰列喺弧線上嘅位置 */
export const rollRowPoint = (offset: number, layout: StageLayout): RollRowPoint => {
    const { arc, booklet } = layout;
    const angle = offset * arc.stepDeg;
    const point = polar(ORIGIN, arc.r, FOCUS_DEG - angle);
    const { above, below } = shownRows(booklet.lyrics.roll);
    return { x: point.x, y: point.y, hidden: offset < -above || offset > below };
};

/**
 * 曲詞編監落咗一行（D203）時歌詞用嘅版面：有 roll.rows 就框上面只見 rows.aboveLowered 格（Duo 打開・橫歌書，W-130：
 * 唔撞最後一行曲詞編監）；冇（手機）或者冇落 = 原本嗰個（同一個物件）
 */
export const rollLayoutFor = (layout: StageLayout, lowered: boolean): StageLayout => {
    const { lyrics } = layout.booklet;
    const { rows } = lyrics.roll;
    if (!lowered || !rows) return layout;
    const roll = { ...lyrics.roll, rows: { ...rows, above: rows.aboveLowered } };
    return { ...layout, booklet: { ...layout.booklet, lyrics: { ...lyrics, roll } } };
};
