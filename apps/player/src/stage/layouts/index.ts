import { DUO_PANE } from './duoPane';
import { PHONE_LAYOUT } from './phone';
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
    ArcListLayout,
    ArmSide,
    BrandLabelLayout,
    ButtonId,
    DiscStylesLayout,
    FavouritesLogoLayout,
    FontWeights,
    HeldTracksGridLayout,
    HeldTracksLayout,
    InfoLayout,
    LayoutId,
    MiniIconLayout,
    MiniTurntableLayout,
    Point,
    PreloadLayout,
    SideArmLayout,
    SkipLayout,
    SkipPreviewLayout,
    StageLayout,
    TextLine,
    TvFitLayout,
    TypographyLayout,
    UpdateButtonLayout,
    WeightLayout,
} from './types';
export type {
    SplitBookLayout,
    SplitControlsLayout,
    SplitDeckLayout,
    SplitStageLayout,
} from './splitTypes';
export { PHONE_LAYOUT };

/** 所有版面。加裝置 = 加一份表再放入呢度；淨空規則測試會自動包埋 */
export const LAYOUTS: readonly StageLayout[] = [PHONE_LAYOUT, DUO_PANE];
