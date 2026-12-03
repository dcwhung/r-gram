/*
 * 連續捲動每格寫入畫面（T-135；設計稿第 23 版 rollApply()）：只改 transform、fill-opacity、visibility 同框線 path，
 * 冇變就唔寫（每格好多句都唔使郁）。唔經 React render。文字層一律唔用 opacity（T-133）。
 */
import { type RollLine, rollAngles, rollFrameHeight } from '../../lyrics/rollLayout';
import { type RollPose, rollPose } from '../../lyrics/rollPose';
import type { StageLayout } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';
import { framePath } from './BookletParts';

interface LineNodes {
    line: SVGGElement;
    strong: SVGGElement;
    plain: SVGGElement;
}

export interface RollNodes {
    lines: LineNodes[];
    frame: SVGPathElement | null;
    /** 上次寫入嘅值（element → attribute → value） */
    written: WeakMap<Element, Map<string, string>>;
}

const pick = (root: Element, selector: string) => root.querySelector<SVGGElement>(selector);

export const collectRollNodes = (root: Element, count: number): RollNodes => {
    const lines: LineNodes[] = [];
    for (let index = 0; index < count; index += 1) {
        const line = pick(root, `[data-roll-line="${index}"]`);
        const strong = line && pick(line, '[data-roll-part="strong"]');
        const plain = line && pick(line, '[data-roll-part="plain"]');
        if (line && strong && plain) lines.push({ line, strong, plain });
    }
    const frame = root.querySelector<SVGPathElement>('[data-part="booklet-frame"]');
    return { lines, frame, written: new WeakMap() };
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

const applyLine = (nodes: RollNodes, target: LineNodes, pose: RollPose, current: boolean) => {
    write(nodes, target.line, 'visibility', pose.hidden ? 'hidden' : null);
    write(nodes, target.line, 'aria-current', current ? 'true' : null);
    if (pose.hidden) return;
    const scale = ratio(pose.scale);
    write(
        nodes,
        target.line,
        'transform',
        `translate(${px(pose.x)} ${px(pose.y)}) scale(${scale})`,
    );
    write(nodes, target.strong, 'fill-opacity', String(ratio(pose.parts.strong)));
    write(nodes, target.plain, 'fill-opacity', String(ratio(pose.parts.plain)));
};

/** 一格：顯示嘅捲動位置 p，同而家唱緊嘅句（讀屏 aria-current；跟播放時間，唔跟滑緊嘅位置；冇 = null） */
export interface RollFrame {
    p: number;
    current: number | null;
}

export const applyRoll = (
    nodes: RollNodes,
    lines: readonly RollLine[],
    { p, current }: RollFrame,
    layout: StageLayout,
): void => {
    const angles = rollAngles(lines, p, layout.booklet.lyrics.roll.open, layout.arc.stepDeg);
    nodes.lines.forEach((target, index) => {
        const line = lines[index];
        if (!line) return;
        const pose = rollPose(line, Math.abs(index - p), angles[index] ?? 0, layout);
        applyLine(nodes, target, pose, index === current);
    });
    if (nodes.frame) write(nodes, nodes.frame, 'd', framePath(layout, rollFrameHeight(lines, p)));
};
