/*
 * 碟疊嘅次序（純函數；設計稿第 21 版 stackOffset()、discs()；Functional Spec D131）：唔再頭尾相接：
 * 前面係刻度上前面嘅碟，後面係後面嘅碟；指住 ♥ 時後面冇碟，指住第一隻碟時前面冇碟。
 * 按刻度次序由底畫到頂：下一隻永遠疊喺而家隻碟上面。
 */

/** 見到嘅範圍外面再多畫一隻：入嚟同出去嘅碟都有過場 */
const EDGE = 1;

export interface StackSlot {
    /** 第幾隻碟（刻度次序） */
    index: number;
    /** 離揀中嗰隻幾遠（−EDGE − 1 至 shown.to + EDGE） */
    offset: number;
}

/** 第 index 隻碟離揀中嗰隻幾遠（揀中嗰隻 = 0；前面嘅係負數） */
export const stackOffset = (index: number, current: number): number => index - current;

/**
 * 畫邊幾隻碟、畫喺邊（由底到頂）：見到嘅範圍（shown）前後各加 EDGE 隻，喺刻度頭尾截斷。
 * 按刻度次序：轉一格留低嘅碟先後唔變（React 唔使搬佢哋喺 DOM 嘅位，CSS 過場唔會斷），碟幾少都係
 */
export const stackSlots = (
    count: number,
    current: number,
    shown: { from: number; to: number },
): StackSlot[] => {
    const first = Math.max(0, current + shown.from - EDGE);
    const last = Math.min(count - 1, current + shown.to + EDGE);
    const slots: StackSlot[] = [];
    for (let index = first; index <= last; index += 1) {
        slots.push({ index, offset: stackOffset(index, current) });
    }
    return slots;
};
