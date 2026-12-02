/*
 * 唱片壓碟嘅細部（設計稿第 21 版補一 recordWeight()、weightFace()）。比例（壓碟半徑、車床面、進度圈、嵌片、
 * 車紋）喺幾何表 `weight`；呢度係線粗、顏色、透明度同 icon 大細。「× r」= 以壓碟半徑做 1，
 * 「× icon」= 以嵌片半徑做 1；其餘係設計單位、透明度或者度。
 */
export const WEIGHT_SHAPE = {
    /** 側面（圓柱漸層）嘅邊線 */
    side: { stroke: '#5a5a5a', width: 1.2 },
    /** 滾花邊：半徑、線粗（× r）、虛線、顏色同透明度 */
    knurl: { r: 0.95, width: 0.09, dash: '2.2 2.9', stroke: '#5e5e5e', opacity: 0.75 },
    /** 車床面（metal()）：車床紋角度、斜邊 */
    top: { rot: 32, bevel: 0.05 },
    /** 車紋：一明一暗（第 0、2 圈白、第 1 圈黑）嘅透明度、線粗 */
    turned: { light: 0.5, dark: 0.14, width: 1.2 },
    /** 左上反光：由嵌片到車床面、角度範圍、透明度 */
    glare: { fromDeg: 196, toDeg: 252, opacity: 0.38 },
    /** 嵌片嘅倒角光邊：比嵌片大幾多、透明度、線粗 */
    bevel: { gap: 2, opacity: 0.7, width: 2 },
    /** 歌單入面圍住壓碟嘅白圈：比壓碟大幾多、線粗 */
    listRing: { gap: 1.5, width: 3 },
    /** 進度圈底圈（黑）嘅透明度 */
    track: { opacity: 0.22 },
    /** play 三角大細（× icon）：歌單、其他 */
    play: { list: 0.9, other: 0.84 },
    /** pause 兩條直條（× icon）：闊、高 */
    pause: { width: 0.26, height: 0.86 },
} as const;
