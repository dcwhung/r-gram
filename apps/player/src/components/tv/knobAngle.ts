/*
 * 電視旋鈕嘅角度（純函數；T-061）。角度係度：0° 向右、順時針為正（同舞台一樣，y 向下）。
 * 量 pointer 角度同 `turnDelta` 喺 `utils/pointer`（同字母盤旋鈕共用，A-008）。
 */
import { clamp01 } from '../../utils/math';

/** 音量把手指住邊：0 = 掃角嘅左端、1 = 右端，中間（0.5）向上 */
export const volumeTurn = (volume: number, sweepDeg: number): number =>
    -sweepDeg / 2 + volume * sweepDeg;

/** 扭咗 turnedDeg 之後嘅音量（成個掃角 = 0 至 1），夾喺 0 至 1 */
export const volumeAfterTurn = (start: number, turnedDeg: number, sweepDeg: number): number =>
    clamp01(start + turnedDeg / sweepDeg);

/** 扭咗幾多格（每格 stepDeg；向右正、向左負；唔夠一格唔算） */
export const seekStepsFor = (turnedDeg: number, stepDeg: number): number =>
    Math.trunc(turnedDeg / stepDeg);
