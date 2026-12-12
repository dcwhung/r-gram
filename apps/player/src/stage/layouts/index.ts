import { DUO_OPEN_PORTRAIT } from './duoOpenPortrait';
import { DUO_PANE } from './duoPane';
import { PHONE_LAYOUT } from './phone';
import { SQUARE } from './square';
import type { StageLayout } from './types';
export type { TvBox, TvLayout } from './tvTypes';
export type {
    ArcLyricsLayout,
    BookletCreditsLayout,
    BookletLayout,
    BookletLyricsLayout,
    LyricFade,
    PausedLyricsLayout,
    PlainLyricsLayout,
    RollLyricsLayout,
    RollRowsLayout,
} from './bookletTypes';

export type {
    ArcFocus,
    ArcListLayout,
    ArmSide,
    BrandLabelLayout,
    ButtonId,
    DiscStylesLayout,
    FavouritesLogoLayout,
    FoldLayout,
    FontWeights,
    HeldTracksGridLayout,
    HeldTracksLayout,
    InfoLayout,
    LayoutId,
    MiniIconLayout,
    MiniTurntableLayout,
    NowCardLayout,
    Point,
    PreloadLayout,
    SideArmLayout,
    SkipLayout,
    SkipPreviewLayout,
    SkipWashScope,
    StageLayout,
    TextLine,
    TvFitLayout,
    TypographyLayout,
    UpdateButtonLayout,
    WeightLayout,
} from './types';
export type {
    DuoOpenPortraitLayout,
    LidPanelLayout,
    SplitBookLayout,
    SplitControlsLayout,
    SplitDeckLayout,
    SplitStageLayout,
} from './splitTypes';
export { PHONE_LAYOUT };

/**
 * 所有版面。加裝置 = 加一份表再放入呢度；淨空規則測試會自動包埋（有 `fold` 嘅逐區驗：唱盤、機蓋；
 * 機蓋表 DUO_LID 由 lidClearance.test 驗）
 */
export const LAYOUTS: readonly StageLayout[] = [PHONE_LAYOUT, DUO_PANE, DUO_OPEN_PORTRAIT, SQUARE];
