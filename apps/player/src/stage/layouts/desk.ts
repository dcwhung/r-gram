import { DESIGN_WIDTH } from '../fitStage';
import { TV_SKIN } from './skin/tv';
import { SIDE_TV_SKIN } from './skin/tvSide';

/** 機身圓角 ÷ 機身闊：跟 MV 側板電視機身（D239：15.6 ÷ 366.2，由兩個常數計，唔抄數字） */
const CORNER_RATIO = SIDE_TV_SKIN.corner / TV_SKIN.w;

/**
 * 電腦唱機機身（CR-033 D239–D241、D245；T-172）。設計稿 `_mockups_/iphone-duo/src/template.html` 嘅 `DESK`、
 * `deskFit`、`deskMarkup`（`#sec-desk`，用戶 2026-12-14 確認第 2 稿）。機身 = Duo 打開・橫成個 1080 × 755 舞台；
 * 元件同 CSS 只讀呢個表（Stage 經 CSS 變數交畀 stage.css）。顏色喺 `styles/tokens.css`（`--color-desk-*`）
 */
export const DESK = {
    /** 機身同視窗邊嘅距離 = 視窗短邊 × 4%（D240） */
    marginRatio: 0.04,
    cornerRatio: CORNER_RATIO,
    /** 機身圓角（設計單位）= 機身闊 × cornerRatio；1440 × 900 約 50 px、1920 × 1080 約 61 px */
    cornerUnits: DESIGN_WIDTH * CORNER_RATIO,
    /** 機身邊嘅高光線（CSS px；顏色 `--color-desk-edge`） */
    edge: { widthPx: 1.5 },
    /** 落影（CSS px）：向下 dy、模糊 blur（= 設計稿 feDropShadow stdDeviation 14 × 2）、不透明度 */
    shadow: { dyPx: 18, blurPx: 28, opacity: 0.55 },
    /**
     * 幼紋（D245：用戶 2026-12-14 睇 T-172 截圖揀「有紙紋」）：true = 全機一塊幼紋（同手機舞台一樣鋪喺漸層上面）；
     * false = 設計稿原樣，機身只有一塊漸層。電腦每屏都唔再鋪自己嘅幼紋（PaneBackdrop 唔畫）
     */
    grain: true,
} as const;
