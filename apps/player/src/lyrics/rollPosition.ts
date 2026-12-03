/*
 * 有時間標記嘅歌詞連續捲動：位置（純函數；T-135、T-138；CR-016、CR-017 D154；設計稿第 23 版補三 rollLayout() 嘅 anchors、
 * rollPosition()）。每一項（row）= 一句，或者一段空白行（連住幾個當一項；用戶 2026-12-03）；一句分咗幾列就佔幾格
 *（span），空白行一格。捲動位置 p = 小數格號（slot）。
 * 停站 = 有時間嘅項（句、只有時間標記嘅空白行）嘅中心（第一格 + (span − 1) ÷ 2）：佢嘅時間到 p 正正係佢（到達框正中）。
 * 兩個停站之間勻速行（A 一半 + 中間冇時間嘅 gap 空格（T-136）+ B 一半）；相隔超過 maxTravelS 先停，到下一站前 maxTravelS 先行。
 * 第一站之前由第一格上面一格行上嚟；最後一站之後首歌完結前 maxTravelS 行去最尾一格下面一格（長度未知 = 停喺度）。
 * 頭尾冇時間嘅空格唔要。減少動態效果：唔捲，每個停站時間到即時跳過去（停站 = 句中心，可以係半格）。
 * 跳位用 lyricSeekGlideMs 緩出滑過去；播放位置一段段跳時按真時間推前（R-039）。
 */
import type { LyricLine } from '@r-gram/catalog';
import { CLOCK_EXTRAPOLATE_MAX_S, SEEK_JUMP_S } from '../config/limits';
import { MOTION } from '../config/motion';

const MS_PER_SECOND = 1000;
const NONE = -1;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

/** 第一格上面嗰格：第一句之前框入面空 */
const BEFORE_FIRST = -1;

/** 一項：句嘅字（空白格 = ''）、開始時間（秒；冇時間嘅 gap 空格 = null）、佔幾格（分咗幾列；冇 = 1） */
export interface RollRow {
    text: string;
    start: number | null;
    span?: number;
}

export interface RollSource {
    rows: RollRow[];
}

/** 後端（T-136）加嘅空格：冇自己嘅時間（t 只係下一句嘅時間） */
type SourceLine = Pick<LyricLine, 't' | 'text'> & { gap?: boolean };

const isBlank = (line: SourceLine) => line.text.trim() === '';

/** 一段空白行併埋一格：入面有冇時間標記嘅空白行（唔係 gap），有就用第一個嘅時間 */
const blankRow = (row: RollRow | undefined, line: SourceLine): RollRow | null => {
    const start = line.gap === true ? null : line.t / MS_PER_SECOND;
    if (row?.text !== '') return { text: '', start };
    return row.start === null && start !== null ? { text: '', start } : null;
};

/** 頭尾冇時間嘅空格唔要（設計稿 rollParse()） */
const trimUntimed = (rows: RollRow[]): RollRow[] => {
    const timed = (row: RollRow | undefined) =>
        row !== undefined && (row.text !== '' || row.start !== null);
    let from = 0;
    let to = rows.length;
    while (from < to && !timed(rows[from])) from += 1;
    while (to > from && !timed(rows[to - 1])) to -= 1;
    return rows.slice(from, to);
};

export const rollRows = (lines: readonly SourceLine[]): RollSource => {
    const rows: RollRow[] = [];
    lines.forEach((line) => {
        if (!isBlank(line)) {
            rows.push({ text: line.text, start: line.t / MS_PER_SECOND });
            return;
        }
        const previous = rows.at(-1);
        const merged = blankRow(previous, line);
        if (!merged) return;
        if (previous?.text === '') rows[rows.length - 1] = merged;
        else rows.push(merged);
    });
    return { rows: trimUntimed(rows) };
};

/** 最後一個時間到咗嘅停站（格號）；冇 = NONE */
const lastStop = (t: number, rows: readonly RollRow[]) => {
    let found = NONE;
    rows.forEach((row, index) => {
        if (row.start !== null && row.start <= t) found = index;
    });
    return found;
};

interface Anchor {
    /** 格號（中心） */
    at: number;
    /** 時間（秒） */
    s: number;
}

/** 停站（有時間嘅項嘅中心）；前面加第一格上面一格（0 秒），後面加最尾一格下面一格（首歌完；未知 = 永遠唔到） */
const anchorsOf = (rows: readonly RollRow[], endS: number | null): Anchor[] => {
    const anchors: Anchor[] = [{ at: BEFORE_FIRST, s: 0 }];
    let slot = 0;
    rows.forEach((row) => {
        const span = row.span ?? 1;
        if (row.start !== null) anchors.push({ at: slot + (span - 1) / 2, s: row.start });
        slot += span;
    });
    anchors.push({ at: slot, s: endS ?? Infinity });
    return anchors;
};

/**
 * 播放時間 t（秒）→ 捲動位置：由 from 錨行去 to 錨，最多用 maxTravelS，行完啱啱到 to.s（設計稿 rollPosition()）
 */
const travel = (t: number, from: Anchor, to: Anchor, maxTravelS: number) => {
    const span = Math.min(maxTravelS, to.s - from.s);
    const k = span > 0 ? clamp01((t - (to.s - span)) / span) : 0;
    return from.at + (to.at - from.at) * k;
};

export const rollPosition = (
    t: number,
    { rows }: RollSource,
    endS: number | null,
    maxTravelS: number,
    reduced = false,
): number => {
    const anchors = anchorsOf(rows, endS);
    // 最後一個時間到咗嘅錨（唔計結尾錨）
    let index = 0;
    while (index + 2 < anchors.length && (anchors[index + 1]?.s ?? Infinity) <= t) index += 1;
    const from = anchors[index] ?? { at: BEFORE_FIRST, s: 0 };
    if (reduced) return from.at;
    return travel(t, from, anchors[index + 1] ?? from, maxTravelS);
};

/** 而家唱緊邊句（讀屏 aria-current）：最後一個時間到咗嘅停站係句先算；第一站之前、空白格 = null */
export const rollCurrent = (t: number, { rows }: RollSource): number | null => {
    const at = lastStop(t, rows);
    return at !== NONE && rows[at]?.text !== '' ? at : null;
};

export interface SmoothClock {
    /** 上次讀到嘅播放位置同佢變（或者開始播）嗰刻（performance.now 毫秒） */
    raw: number;
    rawAt: number;
    playing: boolean;
    /** 開始播之後位置郁過未（未郁 = 未出聲，例如唱臂開場：唔推前，CUI-0001） */
    moved: boolean;
    /** 上一格畀出去嘅時間（秒） */
    t: number;
}

/** 播緊而新讀數落後上一格（未夠跳位）：停喺上一格等佢追上，唔倒退（CUI-0001） */
const forwardOnly = (t: number, last: number) => (t < last && last - t < SEEK_JUMP_S ? last : t);

/**
 * 播放位置未變而播緊：由變嗰刻起按真時間推前（最多 CLOCK_EXTRAPOLATE_MAX_S）；暫停 = 唔郁。
 * 暫停緊、啱啱再播（W-086：暫停期間冇讀）= 由呢刻重新計；再播之後位置郁咗先推前（開場未出聲 = 停喺度）
 */
export const smoothTime = (
    clock: SmoothClock,
    reading: { raw: number; now: number; playing: boolean },
): SmoothClock => {
    const { raw, now, playing } = reading;
    if (!playing || !clock.playing) return { raw, rawAt: now, playing, moved: false, t: raw };
    if (raw !== clock.raw) {
        return { raw, rawAt: now, playing, moved: true, t: forwardOnly(raw, clock.t) };
    }
    const ahead = clock.moved
        ? Math.min(CLOCK_EXTRAPOLATE_MAX_S, (now - clock.rawAt) / MS_PER_SECOND)
        : 0;
    return { ...clock, t: forwardOnly(raw + ahead, clock.t) };
};

/** t 之後下一個有時間嘅格幾時開始（秒）；冇 = null（減少動態效果到時先再行一格，W-086） */
export const nextStopTime = (t: number, { rows }: RollSource): number | null =>
    rows.find((row) => row.start !== null && row.start > t)?.start ?? null;

export interface Glide {
    from: number;
    at: number;
}

export const glideStart = (from: number, at: number): Glide => ({ from, at });

/** 上一格：播放位置（秒）、幾時（毫秒）、播緊未、顯示緊嘅位置、滑緊嘅跳位 */
export interface RollClock {
    t: number;
    now: number;
    playing: boolean;
    shown: number;
    glide: Glide | null;
}

/** 一格之內位置同預計差超過 SEEK_JUMP_S = 跳位 */
const jumped = (last: RollClock, t: number, now: number) => {
    const expected = last.t + (last.playing ? (now - last.now) / MS_PER_SECOND : 0);
    return Math.abs(t - expected) > SEEK_JUMP_S;
};

/** 下一格顯示嘅位置：跳位 = 由而家顯示緊嘅位置緩出滑去目標（設計稿 1 − (1 − k)³）；其餘 = 目標 */
export const rollGlide = (
    last: RollClock,
    input: { t: number; now: number; playing: boolean; target: number },
): RollClock => {
    const { t, now, playing, target } = input;
    const glide = jumped(last, t, now) ? glideStart(last.shown, now) : last.glide;
    if (!glide) return { t, now, playing, shown: target, glide: null };
    const k = clamp01((now - glide.at) / MOTION.scene.lyricSeekGlideMs);
    const shown = k >= 1 ? target : lerp(glide.from, target, 1 - (1 - k) ** 3);
    return { t, now, playing, shown, glide: k >= 1 ? null : glide };
};
