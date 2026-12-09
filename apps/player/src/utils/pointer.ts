/*
 * pointer 同角度嘅純函數（A-008）：字母盤旋鈕（`components/knob`）、電視旋鈕同電視外面嘅薄紗
 * （`components/tv`）共用。角度係度：0° 向右、順時針為正（同舞台一樣，y 向下）。
 * 各個 hook 保留自己嘅狀態機（字母盤有㩒住開、刻度吸附；電視係連續值），呢度只放量度。
 */
import type { Point } from '../stage/layouts';

/** 滑鼠左掣；手指同筆㩒落都係呢個值 */
export const MAIN_BUTTON = 0;

const RAD_TO_DEG = 180 / Math.PI;
const HALF_TURN_DEG = 180;
const FULL_TURN_DEG = 360;

/** 螢幕上一個圓（CSS px） */
export interface ScreenCircle {
    centre: Point;
    radius: number;
}

/** 由 from 轉去 to 最短嗰邊（−180 至 180；順時針為正） */
export const turnDelta = (fromDeg: number, toDeg: number): number => {
    const delta = (((toDeg - fromDeg) % FULL_TURN_DEG) + FULL_TURN_DEG) % FULL_TURN_DEG;
    return delta > HALF_TURN_DEG ? delta - FULL_TURN_DEG : delta;
};

/** pointer 喺中心嘅邊個方向 */
export const pointerAngle = (centre: Point, point: Point): number =>
    Math.atan2(point.y - centre.y, point.x - centre.x) * RAD_TO_DEG;

/** pointer 事件嘅螢幕位置 */
export const pointOf = (event: { clientX: number; clientY: number }): Point => ({
    x: event.clientX,
    y: event.clientY,
});

/** 兩點之間嘅距離 */
export const distanceBetween = (from: Point, to: Point): number =>
    Math.hypot(to.x - from.x, to.y - from.y);

/** 由 start 郁去 point 有冇郁夠 px（啱啱夠都算） */
export const movedBeyond = (start: Point, point: Point, px: number): boolean =>
    distanceBetween(start, point) >= px;

/** 感應圓喺螢幕上嘅圓心同半徑：有 selector 就量入面嗰個元素（搵唔到就量 element 自己） */
export const hitCircle = (element: Element, selector?: string): ScreenCircle => {
    const target = (selector ? element.querySelector(selector) : null) ?? element;
    const box = target.getBoundingClientRect();
    return {
        centre: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
        radius: box.width / 2,
    };
};
