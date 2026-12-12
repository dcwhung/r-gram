/*
 * 有時間標記嘅歌詞連續捲動：每句分列同佔幾格（純函數；T-138；CR-017 D153–D155；設計稿第 23 版補三、補四 rollRows()、
 * rollLayout()、rollItemPos()）。位置 p 見 rollPosition。
 * 斷行：用框入面嘅字（arc.now 44，粗體量）喺行闊之內盡量塞（wrapLine）：先喺空格斷，一個詞放唔落先逐字斷；唔縮字。
 * 每句只計一次，捲動時唔變（框外都係一樣嘅分列）。每列喺弧線上當一格（slot），格與格之間 arc.stepDeg（同句與句一樣）；
 * 句嘅中心 = 第一格 + (列數 − 1) ÷ 2。冇 highlight 框（補四：唔再計框高）。
 */
import { dimHoleRadius, hubKindFor } from '../components/spindle/hubKind';
import type { StageLayout } from '../stage/layouts';
import { arcFocusPoint } from './rollPose';
import { type MeasureAt, wrapLine } from './wrapLine';

/** 框入面嘅列唔縮入（幾列都跟弧線） */
const NO_INDENT = 0;

export interface RollItem {
    /** 句嘅字；空白格 = '' */
    text: string;
    /** 分咗嘅列（空白格 = ['']，一格冇字） */
    rows: string[];
    /** 第一列嘅格號 */
    slot0: number;
    /** 幾列嘅中心（格號）：開始唱嗰刻喺弧線嘅中心位（以前框嘅位置） */
    centre: number;
}

/**
 * 行闊：弧線左邊去到唱片壓碟前面（壓碟 + rim）再留 roll.hubGap（設計稿 rollLayout() 嘅 width ≈ 425.6）。
 * Duo 打開・橫歌書（CR-030）：碟心係虛擬、喺屏外，去到寫死嘅右邊界（plain.right，同直身一欄一樣）。
 * Duo 打開・直機蓋（T-167e，S-923）：由虛擬碟心正右面嘅中心行起，去到左欄右邊（roll.right，唔撞曲詞編監）
 */
export const rollTextWidth = (layout: StageLayout): number => {
    const { booklet, disc } = layout;
    const { lyrics } = booklet;
    const hubRight = disc.x - dimHoleRadius(layout, hubKindFor()) - lyrics.rim;
    const right = lyrics.roll.right ?? lyrics.plain.right ?? hubRight - lyrics.roll.hubGap;
    return right - arcFocusPoint(layout).x;
};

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
    let slot = 0;
    return texts.map((text) => {
        const rows = rowsOf(text, layout, measure);
        const slot0 = slot;
        slot += rows.length;
        return { text, rows, slot0, centre: slot0 + (rows.length - 1) / 2 };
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
