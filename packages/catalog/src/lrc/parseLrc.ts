/*
 * LRC 歌詞 parser（全 project 只有呢一份）：歌曲文字（`song-text/`）嘅同步歌詞交畀佢；轉歌詞 JSON 都喺度。
 * 時間戳：`[mm:ss]`、`[mm:ss.x]`、`[mm:ss.xx]`、`[mm:ss.xxx]`；一行可以有幾個；`[offset:±毫秒]` 會套用。
 * Metadata（`[ti:…]`、`[ar:…]` 等）要獨立一行先會被忽略；其他以 `[` 開頭而讀唔到時間戳嘅行一律報錯。
 * 空行（T-136，擁有人決定 2026-12-03；設計稿第 23 版補二 `rollParse`）：連續嘅空行同只有時間嘅行（`[mm:ss.xx]`）
 * 合併做一行。有只有時間嘅行 = 一行空白時間行，用第一個（嗰行嘅時間）；全部係空行 = 一個 spacer（見 `LyricLine.gap`），
 * 唔使時間標記；第一句之前、最後一句之後冇時間嘅空行唔要（只有時間嘅行照留）。
 */
export interface LyricLine {
    /** 毫秒 */
    t: number;
    /** 空白 = 間奏（播放端唔 highlight 任何一行） */
    text: string;
    /**
     * T-136：歌詞行之間一段連續空行（喺弧線佔一行）。spacer 嘅 `text` 一定係 ''，`t` = 下一行嘅 t，排喺下一行前面：
     * 播放端 binary search（最後一行 t ≤ 而家）搵到嘅係下一行，唔會停喺 spacer；冇呢個欄 = 普通一行。
     * 向後兼容：唔識呢個欄嘅舊播放端當佢係一行空白（間奏），照用
     */
    gap?: true;
}

export type LrcErrorCode = 'EMPTY' | 'NO_TIMESTAMP' | 'INVALID_TIMESTAMP' | 'INVALID_OFFSET';

export interface LrcError {
    /** 第幾行（由 1 開始）；`EMPTY` 係 0 */
    line: number;
    code: LrcErrorCode;
    /** 出錯嗰行嘅原文（已 trim） */
    text: string;
}

export interface LrcResult {
    lines: LyricLine[];
    errors: LrcError[];
}

/** 純文字歌詞嘅一行（Functional Spec D32）：冇時間；空白 = 分段 */
export interface PlainLyricLine {
    text: string;
}

/**
 * 歌詞檔（`/catalog/v1/lyrics/<hash>.json`）內容：`synced` = 有冇時間標記（播放端只喺同步歌詞跟歌行）。
 * 同步歌詞每行 `{ t, text }`，spacer 多一個 `gap: true`（T-136）；純文字每行 `{ text }`，空白 = 分段
 */
export type LyricsJson =
    { synced: true; lines: LyricLine[] } | { synced: false; lines: PlainLyricLine[] };

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const FRACTION_DIGITS = 3;

/** 行頭嘅一個 `[…]` */
const LEADING_TAG = /^\[([^\]]*)\]/;
/** 分鐘 2–3 位（一首歌唔會長過 999 分鐘），秒 2 位，小數 1–3 位 */
const TIMESTAMP = /^(\d{2,3}):(\d{2})(?:\.(\d{1,3}))?$/;
/** 只有數字、冒號同點但格式錯（例如 `1:2`、`00:60.00`）：當錯誤，唔當 metadata（metadata 係 `字母:內容`） */
const TIMESTAMP_LIKE = /^[\d:.]+$/;
/**
 * Metadata（ID tag）：成行只有一個 `[key:value]`。key 係純英文字母或者 `#`（ti、ar、by、length…），
 * 所以有數字嘅 key（`[O0:16.80]`：時間戳打錯字）唔算；value 可以有方括號（`[ti:發現號 [Live]]`）。
 */
const METADATA_LINE = /^\[(?:[A-Za-z]+|#):.*\]$/;
const OFFSET_TAG = /^offset:(.*)$/i;
/** offset 係微調：最多 7 位毫秒（約 2.7 小時），再大當係打錯 */
const OFFSET_VALUE = /^[+-]?\d{1,7}$/;

/** `mm:ss.xxx` → 毫秒；格式或者範圍錯就 null */
const timestampToMs = (tag: string): number | null => {
    const match = TIMESTAMP.exec(tag);
    if (!match) return null;
    const [, minutes = '', seconds = '', fraction = ''] = match;
    if (Number(seconds) >= SECONDS_PER_MINUTE) return null;
    const ms = Number(fraction.padEnd(FRACTION_DIGITS, '0'));
    return (Number(minutes) * SECONDS_PER_MINUTE + Number(seconds)) * MS_PER_SECOND + ms;
};

type ParsedLine =
    | { kind: 'blank' | 'metadata' }
    | { kind: 'offset'; ms: number }
    | { kind: 'lyric'; times: number[]; text: string }
    | { kind: 'error'; code: LrcErrorCode };

/** 讀晒行頭嘅時間戳；遇到唔係時間戳嘅 tag 就停 */
const readTimestamps = (source: string): { times: (number | null)[]; rest: string } => {
    const times: (number | null)[] = [];
    let rest = source;
    for (let tag = LEADING_TAG.exec(rest); tag; tag = LEADING_TAG.exec(rest)) {
        const inner = tag[1] ?? '';
        const ms = timestampToMs(inner);
        if (ms === null && !TIMESTAMP_LIKE.test(inner)) break;
        times.push(ms);
        rest = rest.slice(tag[0].length).trimStart(); // 時間戳之間可以有空格
    }
    return { times, rest };
};

/**
 * 冇讀到時間戳嘅行。以 `[` 開頭但唔係獨立一行 metadata（例如 `[00:1O.00]歌詞`、`[Chorus]副歌`）
 * 當係打錯嘅時間戳報錯：唔可以冇聲冇氣咁掉咗一句歌詞（US-106：錯誤逐行指出）。
 */
const parseUntimedLine = (source: string): ParsedLine => {
    if (METADATA_LINE.test(source)) return { kind: 'metadata' };
    return { kind: 'error', code: LEADING_TAG.test(source) ? 'INVALID_TIMESTAMP' : 'NO_TIMESTAMP' };
};

/** 時間標記嘅形狀：`[數字:…]`，一定有冒號。`[1]`、`[1999]` 係段落編號／年份，唔係時間標記 */
const TIMESTAMP_SHAPED = /^\[\d+:[\d:.]*\]/;

/** 呢行（trim 之後）係咪以時間標記開頭；格式錯嘅時間標記（`[00:60.00]`）都算，metadata 唔算 */
export const startsWithTimestamp = (source: string): boolean =>
    TIMESTAMP_SHAPED.test(source.trim());

const parseLine = (source: string): ParsedLine => {
    if (source === '') return { kind: 'blank' };
    const offset = OFFSET_TAG.exec(LEADING_TAG.exec(source)?.[1] ?? '');
    if (offset) {
        const value = (offset[1] ?? '').trim();
        return OFFSET_VALUE.test(value)
            ? { kind: 'offset', ms: Number(value) }
            : { kind: 'error', code: 'INVALID_OFFSET' };
    }
    const { times, rest } = readTimestamps(source);
    if (times.length === 0) return parseUntimedLine(source);
    const valid = times.filter((ms): ms is number => ms !== null);
    if (valid.length !== times.length) return { kind: 'error', code: 'INVALID_TIMESTAMP' };
    return { kind: 'lyric', times: valid, text: rest.trim() };
};

/**
 * 一段「空」嘅行（空行同只有時間嘅行，連續，中間嘅 metadata / offset 唔計）：
 * none = 唔喺一段入面；untimed = 得空行（未出）；timed = 已經出咗一行只有時間嘅行
 */
type EmptyRun = 'none' | 'untimed' | 'timed';

interface Collected {
    lines: LyricLine[];
    errors: LrcError[];
    offsetMs: number;
    run: EmptyRun;
    /** 之前有冇有字嘅行（第一行之前嘅空行唔要） */
    sung: boolean;
}

/** 空行：開始一段（冇時間，等下一句先決定出唔出） */
const addBlank = (out: Collected): void => {
    if (out.run === 'none') out.run = 'untimed';
};

/** 只有時間嘅行：一段入面只出第一行（連佢嘅每個時間）；之後嘅空行同只有時間嘅行併入佢 */
const addTimedEmpty = (out: Collected, times: number[]): void => {
    if (out.run === 'timed') return;
    out.run = 'timed';
    times.forEach((t) => out.lines.push({ t, text: '' }));
};

/** 有字嘅行（每個時間一行）：前面一段得空行（而且唔係開頭）→ 每個時間前面加 spacer */
const addSung = (out: Collected, times: number[], text: string): void => {
    const spacer = out.run === 'untimed' && out.sung;
    out.run = 'none';
    out.sung = true;
    times.forEach((t) => {
        if (spacer) out.lines.push({ t, text: '', gap: true });
        out.lines.push({ t, text });
    });
};

/**
 * 排好序之後（幾個時間戳嘅行先會亂）：spacer 前面一定要係有字嘅行——排第一或者跟住空白行嘅 spacer 拎走。
 * 最後一段冇時間嘅空行從來唔會出（之後冇有字嘅行）
 */
const dropStraySpacers = (lines: LyricLine[]): LyricLine[] =>
    lines.filter((line, index) => !line.gap || (lines[index - 1]?.text ?? '') !== '');

const collectLine = (out: Collected, raw: string, index: number): void => {
    const text = raw.trim();
    const parsed = parseLine(text);
    if (parsed.kind === 'blank') addBlank(out);
    if (parsed.kind === 'offset') out.offsetMs = parsed.ms;
    if (parsed.kind === 'error') out.errors.push({ line: index + 1, code: parsed.code, text });
    if (parsed.kind !== 'lyric') return;
    if (parsed.text === '') addTimedEmpty(out, parsed.times);
    else addSung(out, parsed.times, parsed.text);
};

/** LRC 慣例：offset 正數 = 歌詞早啲出。結果唔會細過 0 */
const applyOffset = (lines: LyricLine[], offsetMs: number): LyricLine[] =>
    lines.map((line) => ({ ...line, t: Math.max(0, line.t - offsetMs) }));

/**
 * 逐行解析 LRC。錯嘅行唔入 `lines`，喺 `errors` 列出（管理端逐行標示）；
 * 冇任何歌詞行 → 一個 `EMPTY` 錯誤。輸出按時間排序，同一時間保持原文次序。
 */
export const parseLrc = (source: string): LrcResult => {
    const out: Collected = {
        lines: [],
        errors: [],
        offsetMs: 0,
        run: 'none',
        sung: false,
    };
    source.split(/\r?\n/).forEach((raw, index) => collectLine(out, raw, index));
    const { lines, errors } = out;
    if (lines.length === 0 && errors.length === 0)
        errors.push({ line: 0, code: 'EMPTY', text: '' });
    // 先排序後套 offset：壓到 0 嘅行仍然跟原本時間先後。sort 係 stable：同一時間保持原文次序（spacer 喺佢嗰行前面）
    lines.sort((a, b) => a.t - b.t);
    return { lines: applyOffset(dropStraySpacers(lines), out.offsetMs), errors };
};

/** 同步歌詞一行：spacer 先有 `gap` */
const timedJsonLine = ({ t, text, gap }: LyricLine): LyricLine =>
    gap === true ? { t, text, gap } : { t, text };

/** 歌詞檔內容：只抄已知欄位（同步：`t`、`text`，spacer 加 `gap`；純文字：`text`） */
export const toLyricsJson = (lyrics: LyricsJson): LyricsJson =>
    lyrics.synced
        ? { synced: true, lines: lyrics.lines.map(timedJsonLine) }
        : { synced: false, lines: lyrics.lines.map(({ text }) => ({ text })) };
