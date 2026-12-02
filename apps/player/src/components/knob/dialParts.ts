/*
 * 字母盤嘅部分（CR-012 D132；設計稿第 21 版補一 DIAL_PARTS）：字母盤開住時，㩒呢啲唔算「㩒字母盤以外」。
 * 旋鈕、♥ 自己標記 DIAL_PART；碟名下面嘅歌單欄（字母盤開住時照捲得）由 HELD_COLUMN 認。
 */

/** 標記字母盤部分嘅屬性 */
export const DIAL_PART = 'data-dial-part';

/** 加落字母盤部分嘅 SVG 元素 */
export const DIAL_PART_PROPS = { [DIAL_PART]: '' } as const;

/** 碟名下面嘅歌單欄（components/held-tracks；設計稿 [data-scroll]） */
const HELD_COLUMN = '[data-part="held-tracks"]';

/** 所有字母盤部分（`Element.closest()` 用） */
export const DIAL_PARTS_SELECTOR = `[${DIAL_PART}], ${HELD_COLUMN}`;
