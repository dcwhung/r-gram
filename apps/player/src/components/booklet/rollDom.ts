/*
 * 連續捲動每格寫入畫面（T-135、T-138；設計稿第 23 版補三 rollApply()）：只改每列嘅 transform、visibility、
 * 兩份字嘅 fill-opacity，同框線 path；冇變就唔寫（每格好多列都唔使郁）。唔經 React render。
 * 文字層一律唔用 opacity（T-133）。
 */
import { type RollItem, rollFrameHeight, rollItemPos } from '../../lyrics/rollLayout';
import { type RollLook, rollLook, type RollRowPoint, rollRowPoint } from '../../lyrics/rollPose';
import type { StageLayout } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';
import { framePath } from './BookletParts';

interface RowNodes {
    row: SVGGElement;
    strong: SVGGElement;
    plain: SVGGElement;
}

interface ItemNodes {
    line: SVGGElement;
    rows: RowNodes[];
}

export interface RollNodes {
    items: ItemNodes[];
    frame: SVGPathElement | null;
    /** 上次寫入嘅值（element → attribute → value） */
    written: WeakMap<Element, Map<string, string>>;
}

const pick = (root: Element, selector: string) => root.querySelector<SVGGElement>(selector);

const collectRows = (line: Element, count: number): RowNodes[] => {
    const rows: RowNodes[] = [];
    for (let at = 0; at < count; at += 1) {
        const row = pick(line, `[data-roll-row="${at}"]`);
        const strong = row && pick(row, '[data-roll-part="strong"]');
        const plain = row && pick(row, '[data-roll-part="plain"]');
        if (row && strong && plain) rows.push({ row, strong, plain });
    }
    return rows;
};

export const collectRollNodes = (root: Element, items: readonly RollItem[]): RollNodes => {
    const found: ItemNodes[] = [];
    items.forEach((item, index) => {
        const line = pick(root, `[data-roll-line="${index}"]`);
        if (line) found.push({ line, rows: collectRows(line, item.rows.length) });
    });
    const frame = root.querySelector<SVGPathElement>('[data-part="booklet-frame"]');
    return { items: found, frame, written: new WeakMap() };
};

/** 同上次唔同先寫；null = 拎走 */
const write = (nodes: RollNodes, element: Element, name: string, value: string | null) => {
    const seen = nodes.written.get(element) ?? new Map<string, string>();
    nodes.written.set(element, seen);
    const key = value ?? '';
    if (seen.get(name) === key) return;
    seen.set(name, key);
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
};

const applyRow = (nodes: RollNodes, target: RowNodes, point: RollRowPoint, look: RollLook) => {
    write(nodes, target.row, 'visibility', point.hidden ? 'hidden' : null);
    if (point.hidden) return;
    const transform = `translate(${px(point.x)} ${px(point.y)}) scale(${ratio(look.scale)})`;
    write(nodes, target.row, 'transform', transform);
    write(nodes, target.strong, 'fill-opacity', String(ratio(look.strong)));
    write(nodes, target.plain, 'fill-opacity', String(ratio(look.plain)));
};

/** 一格：顯示嘅捲動位置 p（格），同而家唱緊嘅句（讀屏 aria-current；跟播放時間，唔跟滑緊嘅位置；冇 = null） */
export interface RollFrame {
    p: number;
    current: number | null;
}

export const applyRoll = (
    nodes: RollNodes,
    items: readonly RollItem[],
    { p, current }: RollFrame,
    layout: StageLayout,
): void => {
    // 光暗、大細按離框幾多項（一句嘅幾列一齊變）；位置按離框幾多格（每列一格）
    const q = rollItemPos(items, p);
    nodes.items.forEach((target, index) => {
        const item = items[index];
        if (!item) return;
        write(nodes, target.line, 'aria-current', index === current ? 'true' : null);
        const look = rollLook(Math.abs(index - q), layout);
        target.rows.forEach((row, at) =>
            applyRow(nodes, row, rollRowPoint(item.slot0 + at - p, layout), look),
        );
    });
    if (nodes.frame) write(nodes, nodes.frame, 'd', framePath(layout, rollFrameHeight(items, q)));
};
