/*
 * 撥嘅弧線預覽每格寫入畫面（T-140；設計稿第 24 版 swipeArcPreview()）：只改屬性（位置、字級、粗幼、fill-opacity、
 * visibility），冇變就唔寫；唔經 React render。文字層一律唔用 opacity（T-118、T-133：WebKit 剪中文字頂）。
 */
import type { StageLayout } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';
import { ICON_GRID } from '../icons/Icon';
import type { SkipMotion } from './skipMotion';
import { skipIconAlpha, skipRowPose, skipShow } from './skipPreviewRows';

interface RowNodes {
    j: number;
    row: Element;
    number: Element | null;
    title: Element | null;
    icon: Element | null;
}

export interface SkipNodes {
    wash: Element | null;
    rows: RowNodes[];
    written: WeakMap<Element, Map<string, string>>;
}

export const collectSkipNodes = (root: Element): SkipNodes => ({
    wash: root.querySelector('[data-skip="wash"]'),
    rows: [...root.querySelectorAll('[data-skip-row]')].map((row) => ({
        j: Number(row.getAttribute('data-skip-row')),
        row,
        number: row.querySelector('[data-skip="number"]'),
        title: row.querySelector('[data-skip="title"]'),
        icon: row.querySelector('[data-skip="icon"]'),
    })),
    written: new WeakMap(),
});

/** 同上次唔同先寫；null = 拎走 */
const write = (nodes: SkipNodes, element: Element | null, name: string, value: string | null) => {
    if (!element) return;
    const seen = nodes.written.get(element) ?? new Map<string, string>();
    nodes.written.set(element, seen);
    const key = value ?? '';
    if (seen.get(name) === key) return;
    seen.set(name, key);
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
};

const placeText = (
    nodes: SkipNodes,
    element: Element | null,
    at: { x: number; y: number; size: number },
    alpha: string,
) => {
    write(nodes, element, 'x', String(px(at.x)));
    write(nodes, element, 'y', String(px(at.y)));
    write(nodes, element, 'font-size', String(px(at.size)));
    write(nodes, element, 'fill-opacity', alpha);
};

const applyRow = (
    nodes: SkipNodes,
    target: RowNodes,
    layout: StageLayout,
    motion: SkipMotion,
    side: 1 | -1,
) => {
    const show = skipShow(motion.p, motion.fade, layout.skipPreview);
    const pose = skipRowPose(layout, target.j, side, motion.p, show);
    write(nodes, target.row, 'visibility', pose.hidden ? 'hidden' : null);
    if (pose.hidden) return;
    const alpha = String(ratio(pose.alpha));
    placeText(nodes, target.number, { x: pose.x, y: pose.y, size: pose.numberSize }, alpha);
    const titleX = target.number ? pose.titleX : pose.x;
    placeText(nodes, target.title, { x: titleX, y: pose.y, size: pose.size }, alpha);
    write(nodes, target.title, 'class', pose.bold ? 'arc-title arc-title--focus' : 'arc-title');
    const { cx, cy, size } = pose.icon;
    write(
        nodes,
        target.icon,
        'transform',
        `translate(${px(cx)} ${px(cy)}) scale(${ratio(size / ICON_GRID)})`,
    );
    write(
        nodes,
        target.icon,
        'fill-opacity',
        String(ratio(pose.alpha * skipIconAlpha(motion.p, layout.skipPreview))),
    );
};

/** 撥咗 motion.p（同換歌前嘅 fade）：壓暗同每行 */
export const applySkipPreview = (
    nodes: SkipNodes,
    layout: StageLayout,
    motion: SkipMotion,
    side: 1 | -1,
): void => {
    const show = skipShow(motion.p, motion.fade, layout.skipPreview);
    write(nodes, nodes.wash, 'fill-opacity', String(ratio(layout.skipPreview.wash * show)));
    nodes.rows.forEach((row) => applyRow(nodes, row, layout, motion, side));
};
