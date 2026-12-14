/*
 * 圓標下面嘅字（Functional Spec D200；設計稿第 26 版 wordSize()、wordLines()、LABEL_WORD、LABEL_WRAP）：
 * 字高 = min(最大字高, 闊度上限 ÷ 字闊)；一行要縮細過 `minScale` 倍就喺最近中間嘅空格分兩行
 *（第二行闊度上限細啲，兩行用較細嘅字高）；冇空格就一行照縮。所有長度以圓標半徑做 1。
 * 字闊由外面注入（`RB Slab` 真字體量度；冇量度時用設計稿嘅估算），結果按量字函數、版面同字快取（碟疊每格唔重新量）
 */
import type { BrandLabelLayout } from '../../stage/layouts';
import { PHONE_TYPOGRAPHY } from '../../stage/layouts/typography';
import { isCjk } from '../../utils/script';
import type { TextMeasure } from '../../utils/textMeasure';

export type LabelWordLayout = Pick<BrandLabelLayout, 'word' | 'wrap'>;

/** 一行字嘅闊度（以字高做 1，即係 em） */
export type EmWidth = (line: string) => number;

export interface LabelWordLines {
    lines: string[];
    /** 字高（以圓標半徑做 1） */
    size: number;
}

/** 量字用嘅字級（canvas 太細會有取整誤差，量大啲再除返） */
const MEASURE_SIZE = 100;
/** 圓標字嘅字重（Lubalin Graph Book） */
const WORD_WEIGHT = PHONE_TYPOGRAPHY.weights.regular;
const SPACE = ' ';

const sizeFor = (layout: LabelWordLayout, line: string, maxWidth: number, emWidth: EmWidth) =>
    Math.min(layout.word.size, maxWidth / emWidth(line));

/** 最近中間嘅空格（唔計第一個字前面嘅空格）；冇 = -1 */
const middleSpace = (chars: readonly string[]): number => {
    const middle = chars.length / 2;
    return chars.reduce(
        (best, char, index) =>
            char === SPACE &&
            index > 0 &&
            (best < 0 || Math.abs(index - middle) < Math.abs(best - middle))
                ? index
                : best,
        -1,
    );
};

/** 設計稿 wordLines()：一行定兩行、字高 */
export const labelWordLines = (
    text: string,
    layout: LabelWordLayout,
    emWidth: EmWidth,
): LabelWordLines => {
    const { word, wrap } = layout;
    const one = sizeFor(layout, text, word.maxWidth, emWidth);
    const chars = Array.from(text);
    const cut = middleSpace(chars);
    if (one >= word.size * wrap.minScale || cut < 0) return { lines: [text], size: one };
    const first = chars.slice(0, cut).join('');
    const second = chars.slice(cut + 1).join('');
    const size = Math.min(
        sizeFor(layout, first, word.maxWidth, emWidth),
        sizeFor(layout, second, wrap.secondWidth, emWidth),
    );
    const lines = [first, second];
    return { lines, size };
};

/** 設計稿嘅估算：拉丁字每個 `charWidth` 個字高，中日韓字一個字高 */
export const estimateLabelEm =
    (charWidth: number): EmWidth =>
    (line) =>
        Array.from(line).reduce((sum, char) => sum + (isCjk(char) ? 1 : charWidth), 0);

/** 用真字體量（`RB Slab`，即係 Lubalin；冇就 Rokkitt） */
export const measuredLabelEm =
    (measure: TextMeasure): EmWidth =>
    (line) =>
        measure(line, { family: 'slab', size: MEASURE_SIZE, weight: WORD_WEIGHT, spacing: 0 }) /
        MEASURE_SIZE;

/** 量字函數（冇就用版面自己）→ 版面 → 字；版面都做 key：唔同裝置版面字高上限唔同（B-127） */
const cache = new WeakMap<object, WeakMap<LabelWordLayout, Map<string, LabelWordLines>>>();

const cacheFor = (measure: TextMeasure | null, layout: LabelWordLayout) => {
    const owner = measure ?? layout;
    const byLayout =
        cache.get(owner) ?? new WeakMap<LabelWordLayout, Map<string, LabelWordLines>>();
    cache.set(owner, byLayout);
    const known = byLayout.get(layout) ?? new Map<string, LabelWordLines>();
    byLayout.set(layout, known);
    return known;
};

/** 同一個量字函數（字體版本）、同一個版面、同一隻字只排一次 */
export const cachedLabelWordLines = (
    text: string,
    layout: LabelWordLayout,
    measure: TextMeasure | null,
): LabelWordLines => {
    const known = cacheFor(measure, layout);
    const hit = known.get(text);
    if (hit) return hit;
    const emWidth = measure ? measuredLabelEm(measure) : estimateLabelEm(layout.word.charWidth);
    const result = labelWordLines(text, layout, emWidth);
    known.set(text, result);
    return result;
};
