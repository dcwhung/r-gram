/*
 * 共用嘅角度常數同細數學工具（純函數；A-015）：以前喺舞台、字母盤、歌單、歌詞、紋理各自定一份。
 * 角度係度：0° 向右、順時針為正（同舞台一樣，y 向下）。
 */

/** 一個圈（度） */
export const FULL_TURN_DEG = 360;
/** 半個圈（度） */
export const HALF_TURN_DEG = 180;
/** 度 → 弧度 */
export const DEG_TO_RAD = Math.PI / HALF_TURN_DEG;
/** 弧度 → 度 */
export const RAD_TO_DEG = HALF_TURN_DEG / Math.PI;

/** 夾喺 0 至 1 之間 */
export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** 由 from 去 to 嘅 k（0 = from，1 = to；唔夾） */
export const lerp = (from: number, to: number, k: number): number => from + (to - from) * k;

/** Ease-out（三次方）：開頭快、尾段慢；0 → 0，1 → 1 */
export const easeOutCubic = (k: number): number => 1 - (1 - k) ** 3;
