/*
 * 有時間標記嘅歌詞連續捲動：每句嘅樣同角度（純函數；T-135；設計稿第 23 版補一 rollRows()、rollLayout()、rollAngles()、
 * rollFrameH()）。位置 p 見 rollPosition。
 * 每句喺框入面嘅樣：一列放得落就縮字（arc.now → arc.nowMin），再放唔落就斷成幾列（long.size）。
 * 行距同第 22 版逐句排法（以前 timedLayout 嘅弧線）一樣：每句沿弧線（arc.r）相隔 arc.stepDeg。多列句令框變高
 *（列數 × long.pitch + long.pad），隔籬句各推開框多咗嘅高度一半（extraDeg，換算做弧度角）；呢個推開只喺佢近框時打開
 *（roll.open），離開收返。p 嗰句永遠喺框正中，所以每句開始唱嗰刻正正喺框中心；p 係整數時位置同逐句排法一模一樣。
 */
import { dimHoleRadius, hubKindFor } from '../components/spindle/hubKind';
import type { FadeRange, StageLayout } from '../stage/layouts';
import { fitLyricLine } from './fitLyricLine';
import type { MeasureAt } from './wrapLine';

export interface RollLine {
    text: string;
    /** 一列 = 字級（縮咗都算）；多列 = long.size */
    size: number;
    rows: string[];
    /** 喺框入面時框有幾高 */
    frameHeight: number;
    /** 喺框入面時隔籬句推開幾多（框多咗嘅高度換算做弧度角，度） */
    extraDeg: number;
}

const DEG_PER_RAD = 180 / Math.PI;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

/** 框入面可以用嘅闊度：弧線左邊去到壓碟前面（壓碟 + rim）再減 fadeBand（設計稿 rollLayout() 嘅 width） */
export const rollTextWidth = (layout: StageLayout): number => {
    const { arc, booklet, disc } = layout;
    const bandRight = disc.x - dimHoleRadius(layout, hubKindFor()) - booklet.lyrics.rim;
    return bandRight - booklet.lyrics.roll.fadeBand - (disc.x - arc.r);
};

const rollLine = (text: string, layout: StageLayout, measure: MeasureAt): RollLine => {
    const { arc, long } = layout.booklet.lyrics;
    const spec = {
        size: arc.now,
        minSize: arc.nowMin,
        step: arc.nowStep,
        width: rollTextWidth(layout),
        wrapSize: long.size,
        maxRows: long.maxRows,
    };
    const { size, rows } = fitLyricLine(text, spec, measure);
    const single = layout.booklet.frame.height;
    const frameHeight = rows.length > 1 ? rows.length * long.pitch + long.pad : single;
    const extraDeg = ((frameHeight - single) * DEG_PER_RAD) / layout.arc.r;
    return { text, size, rows, frameHeight, extraDeg };
};

/** 每句喺框入面嘅樣（字用粗體量，同框入面一樣） */
export const rollLines = (
    texts: readonly string[],
    layout: StageLayout,
    measure: MeasureAt,
): RollLine[] => texts.map((text) => rollLine(text, layout, measure));

/**
 * 捲動位置 p 時每句離框幾多度（正 = 喺框下面）：相鄰兩句相隔 stepDeg + 兩句「打開咗」嘅 extraDeg 各一半；
 * 離框 ≥ open.to 全收，≤ open.from 全開（設計稿 rollAngles()）
 */
export const rollAngles = (
    lines: readonly RollLine[],
    p: number,
    open: FadeRange,
    stepDeg: number,
): number[] => {
    const opened = (j: number) =>
        (lines[j]?.extraDeg ?? 0) * clamp01((open.to - Math.abs(j - p)) / (open.to - open.from));
    const space = (j: number) => stepDeg + (opened(j) + opened(j + 1)) / 2;
    const anchor = Math.floor(p);
    const start = (anchor - p) * space(anchor);
    const angles = new Array<number>(lines.length).fill(0);
    let u = start;
    for (let j = anchor; j < lines.length; j += 1) {
        if (j >= 0) angles[j] = u;
        u += space(j);
    }
    u = start;
    for (let j = anchor - 1; j >= 0; j -= 1) {
        u -= space(j);
        if (j < lines.length) angles[j] = u;
    }
    return angles;
};

/** 框高：兩句之間連續變（設計稿 rollFrameH()）；頭尾以外用最近嗰句 */
export const rollFrameHeight = (lines: readonly RollLine[], p: number): number => {
    const last = lines.length - 1;
    const clamp = (index: number) => Math.max(0, Math.min(last, index));
    const from = lines[clamp(Math.floor(p))]?.frameHeight ?? 0;
    const to = lines[clamp(Math.ceil(p))]?.frameHeight ?? from;
    return lerp(from, to, p - Math.floor(p));
};
