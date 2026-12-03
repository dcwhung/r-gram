/*
 * 有時間標記嘅歌詞連續捲動：位置（純函數；T-135；CR-016 D149–D152；設計稿第 23 版 rollPosition()、rollTick()）。
 * 捲動位置 p = 小數句號：句 i 開始唱嗰刻 p = i（到達框正中），之後向 i + 1 勻速行；-1 = 第一句之前（框入面空），
 * n = 最後一句之後（行走咗）。兩句相隔超過 maxTravelS：先停，到下一句前 maxTravelS 先行；首歌完結前一樣。
 * 空白行唔佔位（當係停頓）。跳位用 lyricSeekGlideMs 緩出滑過去；播放位置一段段跳時按真時間推前（R-039）。
 */
import type { LyricLine } from '@r-gram/catalog';
import { CLOCK_EXTRAPOLATE_MAX_S, SEEK_JUMP_S } from '../config/limits';
import { MOTION } from '../config/motion';

const MS_PER_SECOND = 1000;
const BEFORE_FIRST = -1;
const HALF = 0.5;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

/** 有字嘅句：開始時間（秒）、緊接佢嘅空白行時間（冇 = null）、字、原本第幾行 */
export interface RollSource {
    starts: number[];
    ends: (number | null)[];
    texts: string[];
    indexes: number[];
}

/** 空白行（冇字嘅時間標記）唔佔位；佢只係結束上一句（上一句由嗰刻開始離框） */
export const rollStarts = (lines: readonly LyricLine[]): RollSource => {
    const source: RollSource = { starts: [], ends: [], texts: [], indexes: [] };
    lines.forEach((line, index) => {
        const seconds = line.t / MS_PER_SECOND;
        if (line.text.trim() === '') {
            const last = source.ends.length - 1;
            if (last >= 0 && source.ends[last] === null) source.ends[last] = seconds;
            return;
        }
        source.starts.push(seconds);
        source.ends.push(null);
        source.texts.push(line.text);
        source.indexes.push(index);
    });
    return source;
};

type Timing = Pick<RollSource, 'starts' | 'ends'>;

/** 最後一句開始咗嘅句（第一句之前 = -1） */
const sungIndex = (t: number, starts: readonly number[]) => {
    let index = BEFORE_FIRST;
    while (index + 1 < starts.length && (starts[index + 1] ?? Infinity) <= t) index += 1;
    return index;
};

/** 冇空白行：由 from 起，到下一句（或者完結）前最多 maxTravelS 先行（設計稿 rollPosition()） */
const travelTo = (t: number, from: number, next: number, maxTravelS: number) => {
    const travel = Math.min(maxTravelS, next - from);
    return travel > 0 ? clamp01((t - (next - travel)) / travel) : 0;
};

/**
 * 有空白行：由空白行嘅時間起離框，行到半格（框入面空）；停；下一句前再行半格到框正中。
 * 兩段各用 min(maxTravelS, 間隔) 嘅一半，所以間隔短 = 一路勻速；最後一句之後冇下一句 = 一段行晒
 */
const leaveFrom = (t: number, end: number, next: number, last: boolean, maxTravelS: number) => {
    const travel = Math.min(maxTravelS, next - end);
    if (travel <= 0) return t >= next ? 1 : 0;
    if (last) return clamp01((t - end) / travel);
    const half = travel / 2;
    if (t < next - half) return HALF * clamp01((t - end) / half);
    return HALF + HALF * clamp01((t - (next - half)) / half);
};

/**
 * 播放時間 t（秒）→ 捲動位置；首歌長度未知（null）= 最後一句一直停喺框入面（除非佢後面有空白行）
 */
export const rollPosition = (
    t: number,
    { starts, ends }: Timing,
    endS: number | null,
    maxTravelS: number,
): number => {
    const index = sungIndex(t, starts);
    const next = starts[index + 1] ?? endS ?? Infinity;
    const end = index < 0 ? null : (ends[index] ?? null);
    if (end === null || t < end) {
        return index + travelTo(t, index < 0 ? 0 : (starts[index] ?? 0), next, maxTravelS);
    }
    const last = index === starts.length - 1;
    const blankNext = last ? Math.min(next, end + maxTravelS) : next;
    return index + leaveFrom(t, end, blankNext, last, maxTravelS);
};

/** 而家唱緊邊句（讀屏 aria-current）：第一句之前、空白行期間 = null */
export const rollCurrent = (t: number, { starts, ends }: Timing): number | null => {
    const index = sungIndex(t, starts);
    if (index < 0) return null;
    const end = ends[index];
    return end !== null && end !== undefined && t >= end ? null : index;
};

export interface SmoothClock {
    /** 上次讀到嘅播放位置同佢變嗰刻（performance.now 毫秒） */
    raw: number;
    rawAt: number;
}

/** 播放位置未變而播緊：由變嗰刻起按真時間推前（最多 CLOCK_EXTRAPOLATE_MAX_S）；暫停 = 唔郁 */
export const smoothTime = (
    clock: SmoothClock,
    reading: { raw: number; now: number; playing: boolean },
): SmoothClock & { t: number } => {
    if (reading.raw !== clock.raw) return { raw: reading.raw, rawAt: reading.now, t: reading.raw };
    const ahead = reading.playing
        ? Math.min(CLOCK_EXTRAPOLATE_MAX_S, (reading.now - clock.rawAt) / MS_PER_SECOND)
        : 0;
    return { ...clock, t: clock.raw + ahead };
};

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
