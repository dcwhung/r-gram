import { SPLIT_SIZE } from './layouts/splitSize';

/*
 * 邊啲裝置當「手機打橫」（T-039；Functional Spec US-015、FR-018、C11：唔做手機橫版，顯示「請打直」）。
 * 其他打橫嘅畫面（平板、iPhone Duo 打開、電腦）：夠闊（≥ Duo 打開・橫比例）用 Duo 打開・橫舞台（`stageMode` = split；
 * T-091f 接入 App 之前照用直度舞台置中）；唔夠闊同 Duo 闔上・橫一樣出「請打直」（CR-029 D218、D219；CR-030）。
 */

/**
 * 手機打橫時嘅短邊（CSS px）上限：最大嘅手機約 430–440；iPhone Duo 打開（612）、平板（≥ 744）都大過佢。
 * 數值係 T-039 嘅建議，Duo 闔上・橫（426）喺 Duo 版面（FR-027）出 mockup 時再定
 */
export const PHONE_MAX_SHORT_SIDE_PX = 500;
/** 主要輸入係手指：電腦拉細視窗唔會當係手機 */
export const COARSE_POINTER_QUERY = '(pointer: coarse)';
/**
 * 主要輸入係滑鼠或者觸控板：用 Duo 打開・橫舞台嘅視窗之中，呢啲先當電腦，加機身同枱面（CR-033 D243；R-57：
 * 認錯都只係有冇機身，版面、操作一樣）
 */
export const DESK_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * Duo「打開・橫」設計舞台比例（`layouts/splitSize.ts` 嘅 `SPLIT_SIZE`，即係幾何表 `SPLIT`：1080 × 755 設計單位；S-793、B-150）。
 * 打橫嘅視窗闊 ÷ 高唔夠呢個比例就出「請打直」（CR-029 D219）
 */
export const OPEN_LANDSCAPE_MIN_RATIO = SPLIT_SIZE.width / SPLIT_SIZE.height;

/** 闊或者高嘅範圍（CSS px，兩頭都計） */
export interface SpanPx {
    min: number;
    max: number;
}

/** 一個姿勢嘅 viewport 尺寸範圍（CSS px） */
export interface SizeRange {
    width: SpanPx;
    height: SpanPx;
}

/*
 * iPhone Duo 三個姿勢嘅尺寸範圍（T-166a；CR-030 D20、D220；Technical Spec「裝置模式」）：沿用 903-player
 * `config/layout.ts`（模擬器 426 × 612、612 × 876、876 × 612；FAQ 466 × 678、890 × 626）。
 * ⚠️ 未喺真機驗證（R-11、U-39）：量咗主畫面 app 同 Safari 分頁嘅 viewport 再收窄。
 */

/** Duo 闔上・直（設計稿 POSTURES.closed，426 × 612） */
export const CLOSED_PORTRAIT_RANGE: SizeRange = {
    width: { min: 420, max: 470 },
    height: { min: 590, max: 690 },
};

/** Duo 打開・直（設計稿 POSTURES.openPortrait，612 × 876） */
export const OPEN_PORTRAIT_RANGE: SizeRange = {
    width: { min: 600, max: 640 },
    height: { min: 860, max: 900 },
};

/**
 * Duo 打開・橫例外（開放問題 v1.37 ②，用戶 2026-12-11）：範圍入面一律用 Duo 打開・橫，就算闊 ÷ 高細過
 * OPEN_LANDSCAPE_MIN_RATIO（B-144：876 × 613、FAQ 890 × 626 都唔夠）。電腦、平板嘅比例規則唔變
 */
export const OPEN_LANDSCAPE_RANGE: SizeRange = {
    width: { min: 860, max: 900 },
    height: { min: 600, max: 640 },
};

/**
 * HomeView 正方形畫面（T-093a；CR-031 D222–D224；設計稿 `_mockups_/home-view/` 嘅 HV_SCREEN_PX 544 × 544）：
 * 沿用 903-player `config/layout.ts` 嘅 `SQUARE_QUERY`。範圍入面一律用 `square`，排喺「請打直」之前
 *（闊略大過高都係，例如瀏覽器工具列食咗高度）；唔分觸控定滑鼠（D223）。
 * ⚠️ 未喺真機驗證（R-11、U-40）
 */
export const SQUARE_RANGE: SizeRange = {
    width: { min: 520, max: 568 },
    height: { min: 520, max: 568 },
};

const inSpan = (value: number, { min, max }: SpanPx): boolean => value >= min && value <= max;

const inRange = ({ width, height }: ViewportInfo, range: SizeRange): boolean =>
    inSpan(width, range.width) && inSpan(height, range.height);

export interface ViewportInfo {
    width: number;
    height: number;
    coarsePointer: boolean;
    /** 主要輸入係滑鼠或者觸控板（DESK_POINTER_QUERY） */
    finePointer: boolean;
}

export const isPhoneLandscape = ({ width, height, coarsePointer }: ViewportInfo): boolean =>
    coarsePointer && width > height && height <= PHONE_MAX_SHORT_SIDE_PX;

/** 打橫但唔夠 Duo 打開・橫咁闊（電腦、平板；CR-029 D219）；Duo 打開・橫範圍入面嘅唔算（v1.37 ②） */
const isNarrowLandscape = (viewport: ViewportInfo): boolean =>
    viewport.width > viewport.height &&
    viewport.width / viewport.height < OPEN_LANDSCAPE_MIN_RATIO &&
    !inRange(viewport, OPEN_LANDSCAPE_RANGE);

/**
 * 要出「請打直」：手機打橫，或者電腦、平板打橫但唔夠闊。HomeView 範圍入面唔出（D223，T-093g：闊略大過高嘅 544 × 530
 * 都用 `square`），同 `stageMode` 一致（useNeedsPortrait 用佢決定出唔出 RotateNotice）
 */
export const needsPortrait = (viewport: ViewportInfo): boolean =>
    !inRange(viewport, SQUARE_RANGE) && (isPhoneLandscape(viewport) || isNarrowLandscape(viewport));

/**
 * 用邊個舞台：直度（手機版）、Duo 打開・橫（兩屏）、出「請打直」（CR-030 T-091a）、
 * Duo 闔上・直、打開・直（T-166a；名跟設計稿 POSTURES）、HomeView 正方形（T-093a；名跟 Technical Spec `LayoutMode`）
 */
export type StageMode = 'portrait' | 'split' | 'rotate' | 'closed' | 'openPortrait' | 'square';

/** 直度（闊 ≤ 高）：先睇 Duo 尺寸範圍，範圍外照舊手機版（手機、平板、電腦直度唔變，D219） */
const portraitMode = (viewport: ViewportInfo): StageMode => {
    if (inRange(viewport, CLOSED_PORTRAIT_RANGE)) return 'closed';
    if (inRange(viewport, OPEN_PORTRAIT_RANGE)) return 'openPortrait';
    return 'portrait';
};

/**
 * HomeView 範圍最先（D223，排喺「請打直」之前）；唔使「請打直」嘅打橫 = 夠闊（或者 Duo 打開・橫範圍），
 * 用 Duo 打開・橫（D218）；其他用直度
 */
export const stageMode = (viewport: ViewportInfo): StageMode => {
    if (inRange(viewport, SQUARE_RANGE)) return 'square';
    if (needsPortrait(viewport)) return 'rotate';
    return viewport.width > viewport.height ? 'split' : portraitMode(viewport);
};

/**
 * 電腦（CR-033 D243）：Duo 打開・橫舞台 + 滑鼠／觸控板，Duo 打開・橫範圍入面一律當 Duo。
 * `StageMode` 唔加值：版面同 `split` 一樣，只係多咗機身同枱面（Stage `desk`）
 */
export const isDesk = (viewport: ViewportInfo): boolean =>
    stageMode(viewport) === 'split' &&
    viewport.finePointer &&
    !inRange(viewport, OPEN_LANDSCAPE_RANGE);
