/*
 * 擬真唱臂嘅漸層同 pattern（設計稿第 25 版 REAL_DEFS 入面嘅 rg-*，只有唱臂用）。
 * id 加 `rg-arm-` 前綴：唔同共用 defs 其他 rg-…（defIds.ts）撞名
 */
const ARM_PAINTS = [
    'cw',
    'ring',
    'dark',
    'headSilver',
    'collarSilver',
    'knurlH',
    'hub',
    'screw',
    'knurl',
    'brush',
    'thread',
    'scale',
] as const;

export type ArmPaint = (typeof ARM_PAINTS)[number];

const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** 漸層／pattern 喺共用 defs 嘅 id */
export const armDefId = (name: ArmPaint): string => `rg-arm-${kebab(name)}`;

/** `fill` / `stroke` 用：`url(#rg-arm-…)` */
export const paint = (name: ArmPaint): string => `url(#${armDefId(name)})`;

export const ARM_PAINT_NAMES: readonly ArmPaint[] = ARM_PAINTS;
