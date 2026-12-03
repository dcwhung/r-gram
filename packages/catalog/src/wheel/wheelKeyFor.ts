import { withoutHiddenCharacters } from '../text/hiddenCharacters';

/** 碟名冇一個睇得到嘅字（空、得空格或者睇唔到嘅字元）時用嘅標記 */
export const WHEEL_KEY_FALLBACK = '?';

/**
 * 第一個睇得到嘅字：空格（連全形空格、不換行空格，即 `trim()` 去走嗰啲）同單獨嘅附加符號（\p{M}）唔算。
 * 用 `\s` 同 `trim()` 一樣嘅範圍，標記先唔會俾 catalog validator 當「頭尾有空白」
 */
const FIRST_VISIBLE = /[^\s\p{M}]/u;

/**
 * 字母盤標記（用戶 2026-12-03 修訂 Functional Spec D69）：「字母盤標記一律用第一個字，字母或符號」。
 * - 碟名第一個字：字母、數字、中文字或者符號都照用（`¿Frank?` → `¿`、`《木漏日》` → `《`）
 * - 開頭嘅空格同睇唔到嘅字元（withoutHiddenCharacters：控制、零寬、bidi 字元）跳過
 * - 先 NFC：拆開寫嘅重音字母（`e` + U+0301）當一個字
 * - 英文字母轉大楷；中文、符號轉極都係自己
 * - 冇睇得到嘅字 → WHEEL_KEY_FALLBACK（`?`）
 * CR-007：永遠自動，唔可以改、唔儲存；生成 catalog 同管理端列表時由碟名計。
 * 有啲字轉大楷之後係幾個字（`ﬃ` → `FFI`、`ß` → `SS`）：只取第一個 code point，標記永遠係一個字（S-156；
 * catalog validator 最多收 2 個字，超過會令成份 catalog 生成失敗）
 */
export const wheelKeyFor = (title: string): string => {
    const visible = withoutHiddenCharacters(title).normalize('NFC');
    const first = FIRST_VISIBLE.exec(visible)?.[0];
    if (!first) return WHEEL_KEY_FALLBACK;
    const [upper] = first.toUpperCase();
    return upper ?? first;
};
