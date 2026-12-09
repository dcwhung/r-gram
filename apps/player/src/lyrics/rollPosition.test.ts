import { MOTION } from '../config/motion';
import { CLOCK_EXTRAPOLATE_MAX_S, SEEK_JUMP_S } from '../config/limits';
import { PHONE_LAYOUT } from '../stage/layouts';
import {
    glideStart,
    rollGlide,
    type RollClock,
    rollCurrent,
    rollPosition,
    rollRows,
    nextStopTime,
    smoothTime,
} from './rollPosition';

const { maxTravelS } = PHONE_LAYOUT.booklet.lyrics.roll;
/** 設計稿第 23 版 ROLL_LYRICS 嘅開始時間（只用時間，唔用字） */
const STARTS = [6.0, 9.2, 12.0, 15.6, 18.4, 34.0, 37.0, 42.0, 44.6, 47.8];
const END_S = 56;
const SOURCE = { rows: STARTS.map((start) => ({ text: '佔位', start })) };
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

describe('rollRows', () => {
    // 用戶 2026-12-03：空白行喺弧線上佔一格空位；連住幾個空白行當一格。
    // 只有時間標記嘅空白行（[mm:ss.xx]）= 有時間嘅空格（框到佢嘅時間會對正佢）；後端加嘅 gap 空格（T-136）= 冇時間嘅空格
    it('should give every sung line and every run of blank lines a row', () => {
        const lines = [
            { t: 1000, text: '佔位一' },
            { t: 4000, text: '  ' },
            { t: 5000, text: '' },
            { t: 6500, text: '佔位二' },
            { t: 8000, text: '', gap: true },
            { t: 8000, text: '佔位三' },
        ];
        expect(rollRows(lines)).toEqual({
            rows: [
                { text: '佔位一', start: 1 },
                { text: '', start: 4 },
                { text: '佔位二', start: 6.5 },
                { text: '', start: null },
                { text: '佔位三', start: 8 },
            ],
        });
    });

    // 設計稿第 23 版補二 rollParse()：頭尾冇時間嘅空行唔要（有時間嘅照留）
    it('should drop untimed blank rows at the start and the end', () => {
        const lines = [
            { t: 0, text: '', gap: true },
            { t: 1000, text: '佔位一' },
            { t: 2000, text: '', gap: true },
        ];
        expect(rollRows(lines).rows).toEqual([{ text: '佔位一', start: 1 }]);
        const timed = [
            { t: 500, text: '' },
            { t: 1000, text: '佔位一' },
        ];
        expect(rollRows(timed).rows).toEqual([
            { text: '', start: 0.5 },
            { text: '佔位一', start: 1 },
        ]);
    });

    it('should time a run of blank lines by its first timed blank line', () => {
        const lines = [
            { t: 1000, text: '佔位一' },
            { t: 3000, text: '', gap: true },
            { t: 3000, text: '' },
            { t: 6000, text: '佔位二' },
        ];
        expect(rollRows(lines).rows[1]).toEqual({ text: '', start: 3 });
    });
});

/*
 * 空白行（T-135，用戶 2026-12-03 第二次決定；設計稿第 23 版補二未到，插值規則暫定）：
 * 有時間嘅空格同句一樣係一個停站（佢嘅時間到 = 正正喺框中心，框入面空）；冇時間嘅空格（gap）唔係停站，
 * 只係兩個停站之間多行一格（照 maxTravelS 規則）
 */
/* 設計稿第 23 版補二 ROLL_FILE、rollParse()、rollPosition(t, anchors, rowCount, reduced)（TPL ~1897–1950） */
describe('rollPosition against mockup version 23 addendum 2', () => {
    /** [時間（秒）或 null（冇時間嘅空行）, 歌詞]：同設計稿示範一樣嘅結構，字係佔位 */
    const FILE: [number | null, string][] = [
        [6.0, '佔位一'],
        [9.2, '佔位二'],
        [12.0, '佔位三'],
        [null, ''],
        [15.6, '佔位四'],
        [18.4, '佔位五'],
        [null, ''],
        [26.0, ''],
        [34.0, '佔位六'],
        [37.0, '佔位七'],
        [42.0, '佔位八'],
        [44.6, '佔位九'],
        [null, ''],
        [null, ''],
        [47.8, '佔位十'],
    ];
    const lines = FILE.map(([start, text]) =>
        start === null ? { t: 0, text, gap: true } : { t: start * 1000, text },
    );
    const source = rollRows(lines);
    /** 設計稿 rollParse() + rollPosition() 照抄 */
    const parsed = (() => {
        const rows: { start: number | null; empty: boolean }[] = [];
        FILE.forEach(([start, text]) => {
            const empty = !text.trim();
            const last = rows.at(-1);
            if (empty && last?.empty) {
                if (last.start === null && start !== null) last.start = start;
                return;
            }
            rows.push({ start, empty });
        });
        return rows;
    })();
    const anchors = parsed.flatMap((row, i) =>
        row.start === null ? [] : [[i, row.start] as const],
    );
    const mockup = (t: number, reduced: boolean) => {
        let i = -1;
        while (i + 1 < anchors.length && anchors[i + 1]![1] <= t) i += 1;
        if (reduced) return i < 0 ? anchors[0]![0] - 1 : anchors[i]![0];
        const [fromRow, fromTime] = i < 0 ? [anchors[0]![0] - 1, 0] : anchors[i]!;
        const [toRow, toTime] = i + 1 < anchors.length ? anchors[i + 1]! : [parsed.length, END_S];
        const travel = Math.min(6, toTime - fromTime);
        const move = toTime - travel;
        return (
            fromRow +
            (travel > 0 ? Math.min(1, Math.max(0, (t - move) / travel)) : 0) * (toRow - fromRow)
        );
    };

    it('should make the same rows', () => {
        expect(source.rows.map((row) => row.start)).toEqual(parsed.map((row) => row.start));
    });

    it.each([
        0, 3, 6, 10, 13, 14.5, 15.6, 17, 20, 22, 26, 30, 33, 37, 43, 45, 46.5, 47.8, 50, 54, 56,
    ])('should match the mockup at %s s', (t) => {
        expect(rollPosition(t, source, END_S, maxTravelS)).toBeCloseTo(mockup(t, false), 10);
        expect(rollPosition(t, source, END_S, maxTravelS, true)).toBe(mockup(t, true));
    });
});

describe('rollPosition with blank rows', () => {
    // 第 0 格 10 s；第 1 格係有時間嘅空格 20 s；第 2 格 40 s；第 3 格 gap 空格；第 4 格 44 s
    const SOURCE_ROWS = {
        rows: [
            { text: '甲', start: 10 },
            { text: '', start: 20 },
            { text: '乙', start: 40 },
            { text: '', start: null },
            { text: '丙', start: 44 },
        ],
    };
    const pos = (t: number, end: number | null = 70) =>
        rollPosition(t, SOURCE_ROWS, end, maxTravelS);

    it('should centre a timed blank row at its time (an empty frame)', () => {
        expect(pos(20 - maxTravelS)).toBe(0);
        expect(pos(20 - maxTravelS / 2)).toBeCloseTo(0.5, 10);
        expect(pos(20)).toBe(1);
        expect(pos(30)).toBe(1);
        expect(pos(40)).toBe(2);
    });

    it('should roll through an untimed spacer row as one more row of travel', () => {
        expect(pos(41)).toBeCloseTo(2 + 2 * (1 / 4), 10);
        expect(pos(42)).toBeCloseTo(3, 10);
        expect(pos(44)).toBe(4);
    });

    it('should mark only sung lines as current', () => {
        expect(rollCurrent(15, SOURCE_ROWS)).toBe(0);
        expect(rollCurrent(25, SOURCE_ROWS)).toBeNull();
        expect(rollCurrent(42, SOURCE_ROWS)).toBe(2);
        expect(rollCurrent(5, SOURCE_ROWS)).toBeNull();
    });
});

/*
 * T-138（CR-017 D154）：設計稿第 23 版補三 rollLayout() 嘅 anchors、rollPosition()：位置用格（slot）計，
 * 每列一格；停站 = 有時間嘅項嘅中心（第一列 + (列數 − 1) ÷ 2）；開頭錨 = 第一格 − 1（0 秒），結尾錨 = 最後一格 + 1
 */
describe('rollPosition with wrapped lines', () => {
    // 甲 1 列 10 s（格 0）；乙 3 列 14 s（格 1–3，中心 2）；gap 空格（格 4）；丙 2 列 20 s（格 5–6，中心 5.5）
    const WRAPPED = {
        rows: [
            { text: '甲', start: 10, span: 1 },
            { text: '乙', start: 14, span: 3 },
            { text: '', start: null },
            { text: '丙', start: 20, span: 2 },
        ],
    };
    const pos = (t: number, reduced = false) => rollPosition(t, WRAPPED, 40, maxTravelS, reduced);

    it('should centre the rows of each line in the frame when it starts (A3)', () => {
        expect(pos(10)).toBe(0);
        expect(pos(14)).toBe(2);
        expect(pos(20)).toBe(5.5);
    });

    it('should travel half of A, the spacer and half of B between their starts', () => {
        expect(pos(17)).toBeCloseTo(2 + (5.5 - 2) / 2, 10);
        expect(pos(12)).toBeCloseTo(1, 10);
    });

    it('should start one slot above the first row and end one slot below the last', () => {
        expect(pos(0)).toBe(-1);
        expect(pos(10 - maxTravelS / 2)).toBeCloseTo(-0.5, 10);
        expect(pos(40 - maxTravelS / 2)).toBeCloseTo(5.5 + (7 - 5.5) / 2, 10);
        expect(pos(40)).toBe(7);
    });

    it('should jump to the centre of each line with reduced motion', () => {
        expect(pos(5, true)).toBe(-1);
        expect(pos(15, true)).toBe(2);
        expect(pos(21, true)).toBe(5.5);
    });

    it('should mark the line by its index, not its slot', () => {
        expect(rollCurrent(21, WRAPPED)).toBe(3);
        expect(nextStopTime(15, WRAPPED)).toBe(20);
    });
});

/*
 * CR-016 R-039：播放位置唔係每格都變（店入面約每秒 4 次；有啲瀏覽器 currentTime 都係一段段跳）。
 * 播緊而位置未變 = 由上次變嗰刻起按真時間推前（最多 CLOCK_EXTRAPOLATE_MAX_S，等卡住時唔會越行越遠）；暫停 = 唔郁
 */
describe('smoothTime', () => {
    const start = { raw: 10, rawAt: 1000, playing: true, moved: true, t: 10 };

    it('should run on between updates while playing', () => {
        expect(smoothTime(start, { raw: 10, now: 1200, playing: true })).toEqual({
            raw: 10,
            rawAt: 1000,
            playing: true,
            moved: true,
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
            playing: true,
            moved: true,
            t: 10.25,
        });
    });

    it('should stay frozen while paused', () => {
        expect(smoothTime(start, { raw: 10, now: 5000, playing: false }).t).toBe(10);
    });

    // W-086：暫停期間唔排 rAF；再播嗰格位置未變，唔好當成暫停咗成段時間都喺度播（唔好即刻推前 0.5 秒再跳返轉頭）
    it('should run on from the moment playback resumes, not from before the pause', () => {
        const paused = { raw: 10, rawAt: 1000, playing: false, moved: false, t: 10 };
        expect(smoothTime(paused, { raw: 10, now: 5000, playing: true })).toEqual({
            raw: 10,
            rawAt: 5000,
            playing: true,
            moved: false,
            t: 10,
        });
    });

    // CUI-0001：開場（唱臂落針、未出聲）store 已經播緊，但位置未郁：唔推前，出聲之後由真位置接上，唔會倒退
    it('should hold a reading that has not moved since playback started', () => {
        const leadIn = { raw: 31, rawAt: 1000, playing: true, moved: false, t: 31 };
        expect(smoothTime(leadIn, { raw: 31, now: 1870, playing: true }).t).toBe(31);
    });

    it('should run on once the reading has moved since playback started', () => {
        const leadIn = { raw: 31, rawAt: 1000, playing: true, moved: false, t: 31 };
        const sounding = smoothTime(leadIn, { raw: 31.02, now: 1890, playing: true });
        expect(sounding).toMatchObject({ t: 31.02, moved: true });
        expect(smoothTime(sounding, { raw: 31.02, now: 1990, playing: true }).t).toBeCloseTo(31.12);
    });

    // CUI-0001（QA 重跑）：出聲之後頭幾個讀數可能落後推前咗嘅時間：播緊唔倒退，停喺度等佢追上
    it('should not step back when a new reading is behind the run-on', () => {
        const ahead = { raw: 31.02, rawAt: 1000, playing: true, moved: true, t: 31.3 };
        expect(smoothTime(ahead, { raw: 31.2, now: 1300, playing: true })).toMatchObject({
            raw: 31.2,
            rawAt: 1300,
            t: 31.3,
        });
    });

    // B-115（S-346）：讀數冇變嗰條路都只准向前：停住等追上之後再讀同一個讀數，t 唔變細（否則倒退約 0.58 秒）
    it('should not step back on the next frame with the same reading while it waits to catch up', () => {
        const waiting = { raw: 31.2, rawAt: 1300, playing: true, moved: true, t: 31.3 };
        expect(smoothTime(waiting, { raw: 31.2, now: 1310, playing: true }).t).toBe(31.3);
    });

    it('should still follow a seek back of more than SEEK_JUMP_S', () => {
        const ahead = { raw: 40, rawAt: 1000, playing: true, moved: true, t: 40.2 };
        expect(smoothTime(ahead, { raw: 31, now: 1300, playing: true }).t).toBe(31);
    });
});

/* W-086：減少動態效果唔排 rAF，播緊時下一個有時間嘅格幾時到先再行一格 */
describe('nextStopTime', () => {
    const rows = {
        rows: [...SOURCE.rows.slice(0, 2), { text: '', start: null }, ...SOURCE.rows.slice(2)],
    };

    it('should give the start of the next timed row after t', () => {
        expect(nextStopTime(0, rows)).toBe(6.0);
        expect(nextStopTime(7, rows)).toBe(9.2);
        expect(nextStopTime(9.2, rows)).toBe(12.0);
    });

    it('should give null after the last timed row', () => {
        expect(nextStopTime(47.8, rows)).toBeNull();
    });
});

/* 跳位：seekGlideMs（= 設計稿 lyricAdvanceMs）快速滑過去，緩出（設計稿 1 − (1 − k)³）；拖住進度 = 每次跳都由而家嘅位置再滑 */
describe('rollGlide', () => {
    /** 設計稿第 23 版 lyricAdvanceMs（播放端冇呢個 token，B-138） */
    const LINE_CHANGE_MS = 300;
    const glideMs = MOTION.scene.lyricSeekGlideMs;
    const clock = (overrides: Partial<RollClock> = {}): RollClock => ({
        t: 10,
        now: 1000,
        playing: true,
        shown: 1.2,
        glide: null,
        ...overrides,
    });

    it('should use the same time as the line change of the mockup', () => {
        expect(glideMs).toBe(LINE_CHANGE_MS);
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
