/*
 * 邊啲裝置當「手機打橫」（T-039；Functional Spec US-015、FR-018、C11：唔做手機橫版，顯示「請打直」）。
 * 其他打橫嘅畫面（平板、iPhone Duo 打開、電腦）：夠闊（≥ Duo 打開・橫比例）照用直度舞台置中（FR-018 後半；fitStage），
 * Duo 打開・橫版面（T-091、T-095）做好之前；唔夠闊同 Duo 闔上・橫一樣出「請打直」（CR-029 D218、D219）。
 */

/**
 * 手機打橫時嘅短邊（CSS px）上限：最大嘅手機約 430–440；iPhone Duo 打開（612）、平板（≥ 744）都大過佢。
 * 數值係 T-039 嘅建議，Duo 闔上・橫（426）喺 Duo 版面（FR-027）出 mockup 時再定
 */
export const PHONE_MAX_SHORT_SIDE_PX = 500;
/** 主要輸入係手指：電腦拉細視窗唔會當係手機 */
export const COARSE_POINTER_QUERY = '(pointer: coarse)';

/**
 * Duo「打開・橫」設計舞台（設計稿 `_mockups_/iphone-duo` 嘅 `SPLIT`：1080 × 755 設計單位）。
 * 打橫嘅視窗闊 ÷ 高唔夠呢個比例就出「請打直」（CR-029 D219）
 */
const OPEN_LANDSCAPE_STAGE = { width: 1080, height: 755 };
export const OPEN_LANDSCAPE_MIN_RATIO = OPEN_LANDSCAPE_STAGE.width / OPEN_LANDSCAPE_STAGE.height;

export interface ViewportInfo {
    width: number;
    height: number;
    coarsePointer: boolean;
}

export const isPhoneLandscape = ({ width, height, coarsePointer }: ViewportInfo): boolean =>
    coarsePointer && width > height && height <= PHONE_MAX_SHORT_SIDE_PX;

/** 打橫但唔夠 Duo 打開・橫咁闊（電腦、平板；CR-029 D219） */
const isNarrowLandscape = ({ width, height }: ViewportInfo): boolean =>
    width > height && width / height < OPEN_LANDSCAPE_MIN_RATIO;

/** 要出「請打直」：手機打橫，或者電腦、平板打橫但唔夠闊 */
export const needsPortrait = (viewport: ViewportInfo): boolean =>
    isPhoneLandscape(viewport) || isNarrowLandscape(viewport);
