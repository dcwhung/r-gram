import { MOTION } from '../config/motion';
import { CLOCK_EXTRAPOLATE_MAX_S, SEEK_JUMP_S } from '../config/limits';
import { PHONE_LAYOUT } from '../stage/layouts';
import {
    glideStart,
    rollGlide,
    type RollClock,
    rollCurrent,
    rollPosition,
    rollStarts,
    smoothTime,
} from './rollPosition';

const { maxTravelS } = PHONE_LAYOUT.booklet.lyrics.roll;
/** 設計稿第 23 版 ROLL_LYRICS 嘅開始時間（只用時間，唔用字） */
const STARTS = [6.0, 9.2, 12.0, 15.6, 18.4, 34.0, 37.0, 42.0, 44.6, 47.8];
const END_S = 56;
const SOURCE = { starts: STARTS, ends: STARTS.map(() => null) };
const at = (t: number, end: number | null = END_S) => rollPosition(t, SOURCE, end, maxTravelS);

/** 設計稿 rollPosition()（第 23 版 TPL ~1892）照抄，用嚟對答案 */
const mockup = (t: number, starts: number[], endS: number) => {
    let i = -1;
    while (i + 1 < starts.length && (starts[i + 1] ?? Infinity) <= t) i += 1;
    const from = i < 0 ? 0 : (starts[i] ?? 0);
    const next = i + 1 < starts.length ? (starts[i + 1] ?? endS) : endS;
    const travel = Math.min(6, next - from);
    const move = next - travel;
    return i + (travel > 0 ? Math.min(1, Math.max(0, (t - move) / travel)) : 0);
};

/* T-135：設計稿第 23 版「歌詞連續捲動」；位置 = 播放時間喺相鄰兩句開始時間之間插值 */
describe('rollPosition', () => {
    it('should put each line in the frame exactly when it starts', () => {
        STARTS.forEach((start, index) => expect(at(start)).toBe(index));
    });

    it('should move evenly between two lines', () => {
        expect(at(9.2 + (12.0 - 9.2) / 2)).toBeCloseTo(1.5, 10);
    });

    it('should hold over a long gap and roll in the last maxTravelS before the next line', () => {
        expect(at(20)).toBe(4);
        expect(at(34.0 - maxTravelS)).toBe(4);
        expect(at(34.0 - maxTravelS / 2)).toBeCloseTo(4.5, 10);
    });

    it('should keep the frame empty before the first line and bring it up in the 6 s before', () => {
        expect(at(0)).toBe(-1);
        expect(at(STARTS[0]! - maxTravelS / 2)).toBeCloseTo(-0.5, 10);
    });

    it('should hold the last line and roll it out in the last maxTravelS of the song', () => {
        expect(at(50)).toBe(STARTS.length - 1);
        expect(at(END_S - maxTravelS / 2)).toBeCloseTo(STARTS.length - 0.5, 10);
        expect(at(END_S)).toBe(STARTS.length);
    });

    it('should hold the last line when the length of the song is unknown', () => {
        expect(at(500, null)).toBe(STARTS.length - 1);
    });

    it.each([0, 3, 6, 7.5, 13, 20, 30, 36, 40, 47.8, 50, 53, 56])(
        'should match the mockup formula at %s s',
        (t) => expect(at(t)).toBeCloseTo(mockup(t, STARTS, END_S), 10),
    );
});

describe('rollStarts', () => {
    it('should take every line with words, and the blank line ending it, skipping blank lines', () => {
        const lines = [
            { t: 1000, text: '佔位一' },
            { t: 4000, text: '  ' },
            { t: 5000, text: '' },
            { t: 6500, text: '佔位二' },
            { t: 8000, text: '佔位三' },
        ];
        expect(rollStarts(lines)).toEqual({
            starts: [1, 6.5, 8],
            ends: [4, null, null],
            texts: ['佔位一', '佔位二', '佔位三'],
            indexes: [0, 3, 4],
        });
    });
});

/*
 * 空白行（冇字嘅時間標記，例如間奏記號；用戶 2026-12-03）：唔佔弧線上嘅位。佢嘅時間一到，上一句就開始離開框；
 * 空白行生效期間框入面係空（上下兩句各離框半格）；之後照 maxTravelS 規則行到下一句（下一句開始唱嗰刻到框正中）。
 * 間隔短過 maxTravelS = 由空白行嘅時間起一路勻速行到下一句
 */
describe('rollPosition with blank lines', () => {
    // 第 0 句 10 s 開始，20 s 有空白行，40 s 第 1 句；第 1 句 44 s 開始，46 s 有空白行，49 s 第 2 句；50 s 尾句（後面有空白行 52 s）
    const BLANKS = { starts: [10, 40, 49, 50], ends: [20, 46, null, 52] };
    const pos = (t: number, end: number | null = 70) => rollPosition(t, BLANKS, end, maxTravelS);

    it('should keep the line in the frame until the blank line', () => {
        expect(pos(10)).toBe(0);
        expect(pos(19.9)).toBe(0);
    });

    it('should start leaving at the blank line and leave the frame empty over a long gap', () => {
        expect(pos(20 + maxTravelS / 4)).toBeCloseTo(0.25, 10);
        expect(pos(20 + maxTravelS / 2)).toBe(0.5);
        expect(pos(30)).toBe(0.5);
        expect(pos(40 - maxTravelS / 2)).toBe(0.5);
        expect(pos(40 - maxTravelS / 4)).toBeCloseTo(0.75, 10);
        expect(pos(40)).toBe(1);
    });

    it('should travel evenly from the blank line to the next line when the gap is short', () => {
        expect(pos(46)).toBe(1);
        expect(pos(47.5)).toBeCloseTo(1.5, 10);
        expect(pos(49)).toBe(2);
    });

    it('should let the last line leave from its blank line', () => {
        expect(pos(51.9)).toBe(3);
        expect(pos(52 + maxTravelS / 2)).toBeCloseTo(3.5, 10);
        expect(pos(52 + maxTravelS)).toBe(4);
        expect(pos(60, null)).toBe(4);
    });

    it('should mark no line as the current one while a blank line is on', () => {
        expect(rollCurrent(15, BLANKS)).toBe(0);
        expect(rollCurrent(25, BLANKS)).toBeNull();
        expect(rollCurrent(40, BLANKS)).toBe(1);
        expect(rollCurrent(5, BLANKS)).toBeNull();
        expect(rollCurrent(53, BLANKS)).toBeNull();
    });
});

/*
 * CR-016 R-039：播放位置唔係每格都變（店入面約每秒 4 次；有啲瀏覽器 currentTime 都係一段段跳）。
 * 播緊而位置未變 = 由上次變嗰刻起按真時間推前（最多 CLOCK_EXTRAPOLATE_MAX_S，等卡住時唔會越行越遠）；暫停 = 唔郁
 */
describe('smoothTime', () => {
    const start = { raw: 10, rawAt: 1000 };

    it('should run on between updates while playing', () => {
        expect(smoothTime(start, { raw: 10, now: 1200, playing: true })).toEqual({
            raw: 10,
            rawAt: 1000,
            t: 10.2,
        });
    });

    it('should stop running on after CLOCK_EXTRAPOLATE_MAX_S (a stall)', () => {
        const later = smoothTime(start, { raw: 10, now: 1000 + 10_000, playing: true });
        expect(later.t).toBe(10 + CLOCK_EXTRAPOLATE_MAX_S);
    });

    it('should take a new reading as it is, from that moment', () => {
        expect(smoothTime(start, { raw: 10.25, now: 1250, playing: true })).toEqual({
            raw: 10.25,
            rawAt: 1250,
            t: 10.25,
        });
    });

    it('should stay frozen while paused', () => {
        expect(smoothTime(start, { raw: 10, now: 5000, playing: false }).t).toBe(10);
    });
});

/* 跳位：seekGlideMs（= lyricAdvanceMs）快速滑過去，緩出（設計稿 1 − (1 − k)³）；拖住進度 = 每次跳都由而家嘅位置再滑 */
describe('rollGlide', () => {
    const glideMs = MOTION.scene.lyricSeekGlideMs;
    const clock = (overrides: Partial<RollClock> = {}): RollClock => ({
        t: 10,
        now: 1000,
        playing: true,
        shown: 1.2,
        glide: null,
        ...overrides,
    });

    it('should use the same time as the line change', () => {
        expect(glideMs).toBe(MOTION.scene.lyricAdvanceMs);
    });

    it('should not glide while the clock runs on', () => {
        const before = clock();
        const next = rollGlide(before, { t: 10.5, now: 1500, playing: true, target: 1.4 });
        expect(next.glide).toBeNull();
        expect(next.shown).toBe(1.4);
    });

    it('should not glide when paused and the clock stays', () => {
        const next = rollGlide(clock({ playing: false }), {
            t: 10,
            now: 3000,
            playing: false,
            target: 1.2,
        });
        expect(next.glide).toBeNull();
    });

    it('should glide from where it was to a seek target, easing out, and finish in time', () => {
        const jump = 10 + SEEK_JUMP_S + 5;
        const first = rollGlide(clock(), { t: jump, now: 1016, playing: true, target: 4 });
        expect(first.glide).toEqual(glideStart(1.2, 1016));
        expect(first.shown).toBe(1.2);
        const half = rollGlide(first, {
            t: jump,
            now: 1016 + glideMs / 2,
            playing: false,
            target: 4,
        });
        expect(half.shown).toBeCloseTo(1.2 + (4 - 1.2) * (1 - 0.5 ** 3), 10);
        const done = rollGlide(half, { t: jump, now: 1016 + glideMs, playing: false, target: 4 });
        expect(done.shown).toBe(4);
        expect(done.glide).toBeNull();
    });

    it('should start again from the shown position when another seek comes (dragging)', () => {
        const first = rollGlide(clock(), { t: 30, now: 1016, playing: true, target: 5 });
        const mid = rollGlide(first, { t: 30, now: 1116, playing: false, target: 5 });
        const again = rollGlide(mid, { t: 40, now: 1132, playing: false, target: 7 });
        expect(again.glide).toEqual(glideStart(mid.shown, 1132));
    });
});
