/*
 * 有時間標記嘅歌詞連續捲動：每句分列同佔幾格（純函數；T-138；CR-017 D153–D155；設計稿第 23 版補三 rollRows()、
 * rollLayout()、rollItemPos()、rollFrameH()）。位置 p 見 rollPosition。
 * 斷行：用框入面嘅字（arc.now 44，粗體量）喺行闊之內盡量塞（wrapLine）：先喺空格斷，一個詞放唔落先逐字斷；唔縮字。
 * 每句只計一次，捲動時唔變（框外都係一樣嘅分列）。每列喺弧線上當一格（slot），格與格之間 arc.stepDeg（同句與句一樣）；
 * 句嘅中心 = 第一格 + (列數 − 1) ÷ 2。框高 = (列數 − 1) × 兩格中心嘅距離（弦長）+ frame.height，喺相鄰兩項之間連續變。
 */
import { dimHoleRadius, hubKindFor } from '../components/spindle/hubKind';
import type { StageLayout } from '../stage/layouts';
import { type MeasureAt, wrapLine } from './wrapLine';

const DEG_TO_RAD = Math.PI / 180;
/** 框入面嘅列唔縮入（幾列都跟弧線） */
const NO_INDENT = 0;

const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

export interface RollItem {
    /** 句嘅字；空白格 = '' */
    text: string;
    /** 分咗嘅列（空白格 = ['']，一格冇字） */
    rows: string[];
    /** 第一列嘅格號 */
    slot0: number;
    /** 幾列嘅中心（格號）：開始唱嗰刻喺框中心 */
    centre: number;
    /** 喺框入面時框有幾高 */
    frameHeight: number;
}

/** 行闊：弧線左邊去到唱片壓碟前面（壓碟 + rim）再留 roll.hubGap（設計稿 rollLayout() 嘅 width ≈ 425.6） */
export const rollTextWidth = (layout: StageLayout): number => {
    const { arc, booklet, disc } = layout;
    const hubRight = disc.x - dimHoleRadius(layout, hubKindFor()) - booklet.lyrics.rim;
    return hubRight - booklet.lyrics.roll.hubGap - (disc.x - arc.r);
};

/** 相鄰兩格中心嘅距離（弦長；設計稿 ROLL_ROW_SPAN ≈ 89.2） */
export const rollRowSpan = ({ arc }: StageLayout): number =>
    2 * arc.r * Math.sin((arc.stepDeg / 2) * DEG_TO_RAD);

const rowsOf = (text: string, layout: StageLayout, measure: MeasureAt): string[] => {
    if (text === '') return [''];
    const spec = {
        size: layout.booklet.lyrics.arc.now,
        width: rollTextWidth(layout),
        indentEm: NO_INDENT,
    };
    return wrapLine(text, spec, measure).map((row) => row.text);
};

/** 每句（空白格都算一項）嘅分列同格；measure 用框入面嘅字（粗體）量 */
export const rollItems = (
    texts: readonly string[],
    layout: StageLayout,
    measure: MeasureAt,
): RollItem[] => {
    const span = rollRowSpan(layout);
    let slot = 0;
    return texts.map((text) => {
        const rows = rowsOf(text, layout, measure);
        const slot0 = slot;
        slot += rows.length;
        const frameHeight = (rows.length - 1) * span + layout.booklet.frame.height;
        return { text, rows, slot0, centre: slot0 + (rows.length - 1) / 2, frameHeight };
    });
};

/** 捲動位置 p（格）→ 第幾項（小數）：喺相鄰兩項嘅中心之間線性，頭尾之外按格數延伸（設計稿 rollItemPos()） */
export const rollItemPos = (items: readonly RollItem[], p: number): number => {
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return p;
    if (p <= first.centre) return p - first.centre;
    for (let k = 0; k + 1 < items.length; k += 1) {
        const a = items[k]?.centre ?? 0;
        const b = items[k + 1]?.centre ?? a;
        if (p <= b) return k + (p - a) / (b - a);
    }
    return items.length - 1 + (p - last.centre);
};

/** 框高：第 q 項（小數）喺相鄰兩項之間連續變（設計稿 rollFrameH()）；頭尾以外用最近嗰項 */
export const rollFrameHeight = (items: readonly RollItem[], q: number): number => {
    const last = items.length - 1;
    const clamp = (index: number) => Math.max(0, Math.min(last, index));
    const from = items[clamp(Math.floor(q))]?.frameHeight ?? 0;
    const to = items[clamp(Math.ceil(q))]?.frameHeight ?? from;
    return lerp(from, to, q - Math.floor(q));
};
