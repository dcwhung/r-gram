/*
 * 字母盤開住時拖碟疊揀碟（純函數；CR-032 D233；設計稿第 30 版 stackDrag）：手指圍住碟疊弧心（orbitPivot）轉幾多度，
 * 碟就沿弧線行幾多度——第 i 隻碟喺弧上嘅角度 = startDeg + (i − 位置) × stepDeg，所以手指向角度大嗰邊轉一個 stepDeg，
 * 碟疊位置就向前一隻（−1）。夾喺刻度頭尾：轉過咗頭嘅角度唔儲起，一反方向拖即刻跟返（同旋鈕 D131）。
 */
import type { ScreenCircle } from '../../utils/pointer';
import { turnDelta } from '../../utils/pointer';
import type { Point, StageLayout } from '../../stage/layouts';

export interface StackDrag {
    /** 碟疊位置（小數；第幾隻碟喺轉盤上） */
    position: number;
    /** 上一次手指喺弧心嘅角度 */
    lastDeg: number;
}

const clamp = (value: number, low: number, high: number): number =>
    Math.min(high, Math.max(low, value));

/** 手指去咗弧心嘅 pointDeg 度：碟疊位置跟住行，夾喺 0 至 last */
export const moveStack = (
    drag: StackDrag,
    pointDeg: number,
    stepDeg: number,
    last: number,
): StackDrag => ({
    position: clamp(drag.position - turnDelta(drag.lastDeg, pointDeg) / stepDeg, 0, last),
    lastDeg: pointDeg,
});

/** 字母盤開到盡時，離轉盤 offset 隻嘅碟喺弧上嘅角度（同 orbitPose 開住嗰陣一樣） */
export const slotAngle = ({ orbit }: StageLayout, offset: number): number =>
    orbit.startDeg + offset * orbit.stepDeg;

/** 見到嘅碟（前 showBefore、後 showAfter 隻），喺刻度頭尾截斷：感應範圍畫邊幾隻 */
export const stackHitSlots = (
    current: number,
    positions: number,
    { showBefore, showAfter }: Pick<StageLayout['orbit'], 'showBefore' | 'showAfter'>,
): number[] => {
    const first = Math.max(0, current - showBefore);
    const last = Math.min(positions - 1, current + showAfter);
    return Array.from({ length: Math.max(0, last - first + 1) }, (_, k) => first + k);
};

/**
 * 弧心喺螢幕上嘅位置：用㩒落嗰個感應圓量舞台去螢幕嘅比例（舞台只會縮放、平移，唔會轉）。
 * `stage` = 嗰個圓喺舞台上嘅圓心同半徑
 */
export const pivotOnScreen = (
    screen: ScreenCircle,
    stage: { centre: Point; r: number },
    pivot: Point,
): Point => {
    const scale = screen.radius / stage.r;
    return {
        x: screen.centre.x + (pivot.x - stage.centre.x) * scale,
        y: screen.centre.y + (pivot.y - stage.centre.y) * scale,
    };
};
