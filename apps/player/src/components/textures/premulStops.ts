import type { Stop, Stops } from './stops';

/** [r, g, b, a]：r g b 0–255，a 0–1 */
export type Rgba = readonly [number, number, number, number];

/** 兩個色標之間分幾段（補 PREMUL_STEPS − 1 個中間色標） */
export const PREMUL_STEPS = 4;

const HEX_CHANNELS = [1, 3, 5] as const;
const HEX_WIDTH = 2;
const HEX_RADIX = 16;
const ALPHA_DECIMALS = 1000;
const RGB = [0, 1, 2] as const;

/** '#rrggbb'、'rgb(…)'、'rgba(…)' → [r, g, b, a] */
export const parseColor = (color: string): Rgba => {
    if (color.startsWith('#')) {
        const [r, g, b] = HEX_CHANNELS.map((i) =>
            parseInt(color.slice(i, i + HEX_WIDTH), HEX_RADIX),
        );
        return [r ?? 0, g ?? 0, b ?? 0, 1];
    }
    const [r = 0, g = 0, b = 0, a = 1] = color
        .replace(/rgba?\(|\)/g, '')
        .split(',')
        .map(Number);
    return [r, g, b, a];
};

/** [r, g, b, a] → 'rgba(…)'（RGB 取整，alpha 三位小數） */
export const formatColor = ([r, g, b, a]: Rgba): string =>
    `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${Math.round(a * ALPHA_DECIMALS) / ALPHA_DECIMALS})`;

/** 預乘 alpha 插值（同 CSS 漸變一樣）：p → q，t 0–1 */
export const mixPremul = (p: Rgba, q: Rgba, t: number): Rgba => {
    const a = p[3] + (q[3] - p[3]) * t;
    if (a <= 0) return [0, 0, 0, 0];
    const [r, g, b] = RGB.map((i) => (p[i] * p[3] + (q[i] * q[3] - p[i] * p[3]) * t) / a);
    return [r ?? 0, g ?? 0, b ?? 0, a];
};

/** 由上一個色標到呢個之間嘅中間色標（同一位置 = 硬邊，唔補） */
const between = (prev: Stop, color: Rgba, at: number): Stop[] => {
    const [prevColor, from] = prev;
    if (at <= from) return [];
    const start = parseColor(prevColor);
    return Array.from({ length: PREMUL_STEPS - 1 }, (_, i) => {
        const t = (i + 1) / PREMUL_STEPS;
        return [formatColor(mixPremul(start, color, t)), from + (at - from) * t];
    });
};

/**
 * canvas 漸變喺未預乘 alpha 下插值（CSS 係預乘）：半透明黑 → 透明白之間會發灰。
 * 每兩個色標之間按預乘補中間色標；透明色標拆做兩個，兩邊各借鄰居嘅 RGB（設計稿 premulStops）
 */
export const premulStops = (stops: Stops): Stop[] =>
    stops.flatMap(([color, at], i) => {
        const c = parseColor(color);
        const prevStop = stops[i - 1];
        const before = prevStop ? between(prevStop, c, at) : [];
        if (c[3] !== 0) return [...before, [formatColor(c), at] as Stop];
        const prev = prevStop ? parseColor(prevStop[0]) : c;
        const nextStop = stops[i + 1];
        const next = nextStop ? parseColor(nextStop[0]) : c;
        return [
            ...before,
            [formatColor([prev[0], prev[1], prev[2], 0]), at] as Stop,
            [formatColor([next[0], next[1], next[2], 0]), at] as Stop,
        ];
    });
