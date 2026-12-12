/*
 * 有時間標記嘅歌詞連續捲動：每格嘅樣（純函數；T-135、T-138；設計稿第 23 版補三 rollOpacity()、rollApply()）。
 * - 光暗、大細、粗幼按「離框幾多項」（d）計，一句嘅幾列一齊變：粗（strong）同幼（plain）兩份按 near = 1 − d 交替，
 *   大細由 arc.other 到 arc.now（字用 arc.now 畫，scale 縮）
 * - 位置按「離框幾多格」（k）計：每列喺同碟同心嘅弧線上 polar(碟心, arc.r, arcFocus.deg + arcFocus.dir × k × stepDeg)
 *  （手機 180、−1；Duo 打開・直機蓋 0、1），座標以碟心做 0
 * 光暗係每份自己嘅 fill-opacity（光暗 × 交替比例）：文字層一律唔用 opacity（T-133：WebKit 會剪中文字頂）
 */
import { polar } from '../stage/geometry';
import type { ArcFocus, LyricFade, Point, RollLyricsLayout, StageLayout } from '../stage/layouts';
import { clamp01, lerp } from '../utils/math';

/** 手機（同冇寫 arcFocus 嘅版面）：框喺碟心正左面，向下一行角度減 */
const PHONE_FOCUS: ArcFocus = { deg: 180, dir: -1 };
const ORIGIN = { x: 0, y: 0 };

const focusOf = (layout: StageLayout): ArcFocus => layout.arcFocus ?? PHONE_FOCUS;

/**
 * 弧線中心行（以前框嘅位置）喺舞台嘅位置：手機 = 碟心正左面 arc.r（照舊直接減，唔經三角函數）；
 * Duo 打開・直機蓋 = 虛擬碟心正右面（130, 510；設計稿 ARC_BASE 0）
 */
export const arcFocusPoint = (layout: StageLayout): Point => {
    const { disc, arc } = layout;
    if (!layout.arcFocus) return { x: disc.x - arc.r, y: disc.y };
    return polar(disc, arc.r, layout.arcFocus.deg);
};

/** 打開時離框 offset 格嗰列由中心沿弧線轉出嚟幾多度（設計稿 arcSpread() = −ARC_DIR × k × step） */
export const rollSpread = (offset: number, layout: StageLayout): number =>
    -focusOf(layout).dir * offset * layout.arc.stepDeg;

/** D203（B-161 A）：歌詞成組向下移 `drop`（Duo 打開・直機蓋 lyricDrop；設計稿 arcY() + lyricDrop）；0 = 原本嗰個 */
export const dropLyrics = (layout: StageLayout, drop: number): StageLayout =>
    drop === 0 ? layout : { ...layout, disc: { ...layout.disc, y: layout.disc.y + drop } };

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
    const { deg, dir } = focusOf(layout);
    const point = polar(ORIGIN, arc.r, deg + dir * offset * arc.stepDeg);
    const { above, below } = shownRows(booklet.lyrics.roll);
    return { x: point.x, y: point.y, hidden: offset < -above || offset > below };
};

/** 框上面見幾多格：落咗一行（D203；HomeView = 有原本嗰隻碟一行，CUI-0004）= aboveLowered；有單曲簡介 = aboveNote（HomeView）；冇 = null（原本嗰個） */
const aboveFor = (rows: RollLyricsLayout['rows'], lowered: boolean, note: boolean) => {
    if (!rows) return null;
    if (lowered) return rows.aboveLowered;
    return note ? (rows.aboveNote ?? null) : null;
};

/**
 * 左上資訊多咗行時歌詞用嘅版面：曲詞編監落咗一行（D203）就框上面只見 rows.aboveLowered 格（Duo 打開・橫歌書，W-130：
 * 唔撞最後一行曲詞編監；HomeView D231：唔撞第四行）；有單曲簡介（`note`）就見 rows.aboveNote 格（HomeView W-176）。
 * 冇 roll.rows（手機）或者冇多行 = 原本嗰個（同一個物件）
 */
export const rollLayoutFor = (layout: StageLayout, lowered: boolean, note = false): StageLayout => {
    const { lyrics } = layout.booklet;
    const { rows } = lyrics.roll;
    const above = aboveFor(rows, lowered, note);
    if (above === null || !rows) return layout;
    const roll = { ...lyrics.roll, rows: { ...rows, above } };
    return { ...layout, booklet: { ...layout.booklet, lyrics: { ...lyrics, roll } } };
};
