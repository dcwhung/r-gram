/*
 * 擬真材質共用嘅濾鏡（設計稿 realBlur()、realInset()）：同一組數只放一個入共用 defs，零件用到先加（懶建）。
 * 零件用 hook 攞 `url(#…)`；RealFilterDefs（喺 SvgDefs 入面）畫出已經用過嘅
 */
import { useLayoutEffect, useSyncExternalStore } from 'react';
import { px } from '../svgNumber';

/** CSS inset box-shadow：只出陰影，疊喺形狀上面 */
export interface InsetSpec {
    dx: number;
    dy: number;
    blur: number;
    color: string;
    opacity: number;
}

export type RealFilter =
    { kind: 'blur'; id: string; std: number } | ({ kind: 'inset'; id: string } & InsetSpec);

/** 數字入 id：一位小數，'.' → '_'，'-' → 'm' */
const idPart = (value: number): string => String(px(value)).replace('.', '_').replace('-', 'm');

export const blurFilterId = (std: number): string => `rsb-${idPart(std)}`;

export const insetFilterId = ({ dx, dy, blur, color, opacity }: InsetSpec): string =>
    `rsi-${[dx, dy, blur, opacity].map(idPart).join('-')}-${color.replace('#', '')}`;

export interface FilterRegistry {
    addBlur: (std: number) => void;
    addInset: (spec: InsetSpec) => void;
    /** 已經用過嘅濾鏡（冇新嘅 = 同一個 array） */
    list: () => readonly RealFilter[];
    subscribe: (listener: () => void) => () => void;
}

export const createFilterRegistry = (): FilterRegistry => {
    let filters: readonly RealFilter[] = [];
    const listeners = new Set<() => void>();
    const add = (filter: RealFilter) => {
        if (filters.some(({ id }) => id === filter.id)) return;
        filters = [...filters, filter];
        listeners.forEach((listener) => listener());
    };
    return {
        addBlur: (std) => add({ kind: 'blur', id: blurFilterId(std), std: px(std) }),
        addInset: (spec) => add({ kind: 'inset', id: insetFilterId(spec), ...spec }),
        list: () => filters,
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
};

/** 成個 app 共用一個 */
export const SHARED_FILTERS = createFilterRegistry();

/** RealFilterDefs 用：已經用過嘅濾鏡 */
export const useRealFilters = (registry: FilterRegistry): readonly RealFilter[] =>
    useSyncExternalStore(registry.subscribe, registry.list);

/** 模糊（stdDeviation 用零件自己嘅座標）→ `url(#rsb-…)`；畫之前（layout effect）加入 defs */
export const useBlurFilter = (std: number, registry: FilterRegistry = SHARED_FILTERS): string => {
    useLayoutEffect(() => registry.addBlur(std), [registry, std]);
    return `url(#${blurFilterId(std)})`;
};

/** 內陰影 → `url(#rsi-…)` */
export const useInsetFilter = (
    spec: InsetSpec,
    registry: FilterRegistry = SHARED_FILTERS,
): string => {
    const { dx, dy, blur, color, opacity } = spec;
    useLayoutEffect(
        () => registry.addInset({ dx, dy, blur, color, opacity }),
        [registry, dx, dy, blur, color, opacity],
    );
    return `url(#${insetFilterId(spec)})`;
};
