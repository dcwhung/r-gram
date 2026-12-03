/*
 * 碟疊嘅次序（純函數；設計稿第 21 版 stackOffset()、discs()；Functional Spec D131）：唔再頭尾相接：
 * 前面係刻度上前面嘅碟，後面係後面嘅碟；指住 ♥ 時後面冇碟，指住第一隻碟時前面冇碟。
 * 按刻度次序由底畫到頂：下一隻永遠疊喺而家隻碟上面。
 * 第 22 版補三：碟疊位置可以係小數（擰緊旋鈕時連續跟手指），離佢嘅距離都係小數。
 */
import type { StageLayout } from '../../stage/layouts';

/** 見到嘅範圍外面再多畫一隻：入嚟同出去嘅碟都有過場 */
const EDGE = 1;

export interface StackSlot {
    /** 第幾隻碟（刻度次序） */
    index: number;
    /** 離碟疊位置幾遠（前面嘅係負數；擰緊時可以係小數） */
    offset: number;
}

/** 第 index 隻碟離碟疊位置幾遠（揀中嗰隻 = 0；前面嘅係負數） */
export const stackOffset = (index: number, position: number): number => index - position;

/**
 * 畫邊幾隻碟、畫喺邊（由底到頂）：見到嘅範圍（前 showBefore、後 showAfter）前後各加 EDGE 隻，喺刻度頭尾截斷；
 * 位置係小數時兩邊都計。按刻度次序：轉一格留低嘅碟先後唔變（React 唔使搬佢哋喺 DOM 嘅位，CSS 過場唔會斷）
 */
export const stackSlots = (
    count: number,
    position: number,
    { showBefore, showAfter }: Pick<StageLayout['orbit'], 'showBefore' | 'showAfter'>,
): StackSlot[] => {
    const first = Math.max(0, Math.floor(position) - showBefore - EDGE);
    const last = Math.min(count - 1, Math.ceil(position) + showAfter + EDGE);
    const slots: StackSlot[] = [];
    for (let index = first; index <= last; index += 1) {
        slots.push({ index, offset: stackOffset(index, position) });
    }
    return slots;
};
