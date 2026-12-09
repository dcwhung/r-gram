/*
 * 橫向提示頁嘅版面數字（CR-025；設計稿 _mockups_/rotate-notice）：唱片機放大擺左下，碟被左邊同下邊切走一部分。
 * 全部係資料，元件只讀呢張表；數值以設計稿 preview-entry.tsx 嘅常數做準。
 */
import { PHONE_LAYOUT } from './phone';

const SCREEN_HEIGHT_PT = 390;
/** 主畫面 1 設計單位 = 手機闊 390pt ÷ 1080（螺絲大細跟 app） */
const UNIT = SCREEN_HEIGHT_PT / 1080;
const SCREW_INSET_UNITS = 62;

export const ROTATE_NOTICE_LAYOUT = {
    /** 設計畫面（橫向 iPhone）：量度到嘅畫面用 contain 縮放入呢個框 */
    frame: { width: 844, height: 390 },
    /** 整部唱片機縮放（設計稿 K） */
    machineScale: 0.321,
    /** 碟心喺畫面嘅位置 */
    centre: { x: 68, y: 306 },
    /** 機嘅右邊界：碟滑入滑出喺呢度裁走（要喺碟邊之外、封面之前） */
    machineRight: 310,
    /** 唱臂軸心（設計單位，碟嘅右上、碟外面）；成隻臂左右反轉，再轉 turnDeg */
    arm: { pivot: { x: 1608, y: 512 }, turnDeg: 40, parkDeg: 154 },
    /**
     * 碟滑入滑出嘅裁剪框向左、上、下伸幾遠（設計單位）：遠過碟同轉盤，淨係右邊（machineRight）真係裁。
     * 設計稿 preview-entry.tsx `rn-clip` 嘅 ±4000
     */
    clipReach: 4000,
    /**
     * 紙底光暈縱向拉長（橫向屏幕比較扁，拉長令光暈夠高）。
     * 設計稿 preview-entry.tsx `rn-paper` 嘅 `PAPER.size.y * 2.1`
     */
    paperVerticalStretch: 2.1,
    /** 碟滑走嘅距離（設計單位）：夠碟出晒轉盤 */
    slideUnits: 1700,
    cover: 150,
    /** 冇封面時專輯圖圓標嘅 logo 中心（圓標半徑嘅比例）：0 = 正中間（用戶 2026-12-09；碟面照舊 -0.63） */
    coverLogoCentreY: 0,
    /** 歌名跑馬燈：兩份歌名之間嘅空位（px，設計框座標） */
    titleMarqueeGap: 48,
    /** 跑馬燈時歌名框左右兩邊淡出嘅闊度（px） */
    titleMarqueeFade: 16,
    screws: { inset: SCREW_INSET_UNITS * UNIT, scale: UNIT },
    /** 右邊資訊欄：左界、右邊距（跟機嘅右邊界），底部提示離底 */
    info: { left: 372, right: 44, hintBottom: 22 },
} as const;

/** 正方專輯圖用嘅圓標版面：同碟面一樣，淨係 logo 放正中間（`coverLogoCentreY`） */
export const COVER_BRAND_LAYOUT = {
    ...PHONE_LAYOUT.brandLabel,
    logo: { ...PHONE_LAYOUT.brandLabel.logo, centreY: ROTATE_NOTICE_LAYOUT.coverLogoCentreY },
};
