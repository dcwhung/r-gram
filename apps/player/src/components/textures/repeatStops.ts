import type { Stop, Stops } from './stops';

/** 浮點誤差：週期加到總長嗰下唔好差少少就漏咗最後一個色標 */
const EPSILON = 1e-9;

/**
 * CSS repeating-*-gradient → 一般漸變（設計稿 realistic.js repeatStops）：
 * 每個週期重複 `points`，一直到 `total`；交返嘅位置係 `total` 嘅分數（0–1）
 */
export const repeatStops = (period: number, points: Stops, total: number): Stop[] => {
    const out: Stop[] = [];
    for (let base = 0; base < total - EPSILON; base += period) {
        points.forEach(([color, at]) => {
            if (base + at <= total + EPSILON) out.push([color, Math.min(1, (base + at) / total)]);
        });
    }
    return out;
};
