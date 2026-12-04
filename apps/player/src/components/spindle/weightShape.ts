/*
 * 唱片壓碟上面嘅 icon 同進度圈（設計稿第 21 版補一 weightFace()）。比例（壓碟半徑、進度圈、嵌片）喺幾何表
 * `weight`；呢度係透明度同 icon 大細。「× icon」= 以嵌片半徑做 1。
 * 壓碟本體（第 25 版 recordWeightReal()）嘅畫法見 stage/layouts/skin/metalParts WEIGHT_REAL。
 */
export const WEIGHT_SHAPE = {
    /** 進度圈底圈（黑）嘅透明度 */
    track: { opacity: 0.22 },
    /** play 三角大細（× icon）：歌單、其他 */
    play: { list: 0.9, other: 0.84 },
    /** pause 兩條直條（× icon）：闊、高 */
    pause: { width: 0.26, height: 0.86 },
} as const;
