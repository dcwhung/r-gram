/*
 * 黑膠碟面嘅細部（設計稿第 21 版補一 VINYL、grooves()、vinylSheen()、holeEdge()、vinylLabelArt()、
 * pictureDiscArt()、FAV_LABEL）。碟款本身嘅比例（碟孔、圓標、坑紋範圍、封面、碟邊）喺幾何表 `discStyles`；
 * 呢度係以半徑 ART（500）畫嘅線粗、透明度同角度。「× r」= 以碟半徑做 1；其餘係設計單位、透明度或者度。
 */
export const VINYL_SHAPE = {
    /** 坑紋：幾多條（一明一暗交替）；明、暗嘅透明度；線粗（× r） */
    rings: { count: 56, light: 0.06, dark: 0.24, width: 0.0045 },
    /** 「歌與歌之間」嘅光滑闊圈：喺坑紋範圍嘅邊度（0–1）；透明度；線粗（× r） */
    gaps: { at: [0.18, 0.41, 0.63, 0.82], opacity: 0.08, width: 0.011 },
    /**
     * 反光（光源喺左上，固定唔轉）：每條光嘅中心角度同半闊（度）；透明度；後面兩條幼光再光 thinBoost 倍；
     * 由坑紋起點（grooves[0]）照到碟邊
     */
    sheen: {
        bands: [
            { deg: -58, half: 13 },
            { deg: 122, half: 13 },
            { deg: -34, half: 5 },
            { deg: 146, half: 5 },
        ],
        opacity: 0.14,
        thinFrom: 2,
        thinBoost: 1.6,
        /** 模糊（設計稿 fSheen：stdDeviation 16；濾鏡範圍向外多 30 %） */
        blur: 16,
        filterMargin: 30,
    },
    /** 圖案黑膠：封面上嘅坑紋同反光淡啲，封面先睇得清 */
    picture: { grooves: 0.55, sheen: 0.8 },
    /** 圓標款：碟邊冇坑紋嗰圈嘅顏色；圓標邊線（縮入、透明度、粗） */
    label: { edgeColour: '#2a2a2a', outline: { inset: 1, opacity: 0.35, width: 2 } },
    /** 成隻碟嘅外框線：透明度、粗 */
    outline: { opacity: 0.7, width: 1.5 },
    /** 圖案款：封面邊嗰條線嘅透明度、粗 */
    coverEdge: { opacity: 0.35, width: 1.2 },
    /** 碟孔邊：一圈暗線，外面隔 glowGap 再一圈光邊（似壓出嚟嘅孔） */
    hole: { width: 1.5, opacity: 0.5, glowGap: 2.5, glowOpacity: 0.12 },
    /** Favourites 碟嘅紅色圓標 */
    favouritesLabel: '#b3192f',
} as const;

/** 設計稿 n(v × 100) / 100：透明度到千分位（一次除，唔會出 0.22399999999999998） */
const THOUSANDTHS = 1000;
export const opacityOf = (value: number): number => Math.round(value * THOUSANDTHS) / THOUSANDTHS;
