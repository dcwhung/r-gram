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
} from './bookletTypes';

export type {
    ArcListLayout,
    BrandLabelLayout,
    ButtonId,
    DiscStylesLayout,
    FavouritesLogoLayout,
    HeldTracksLayout,
    InfoLayout,
    LayoutId,
    MiniIconLayout,
    MiniTurntableLayout,
    Point,
    PreloadLayout,
    SkipLayout,
    SkipPreviewLayout,
    StageLayout,
    TextLine,
    UpdateButtonLayout,
    WeightLayout,
} from './types';
export { PHONE_LAYOUT };

/** 所有版面。加裝置 = 加一份表再放入呢度；淨空規則測試會自動包埋 */
export const LAYOUTS: readonly StageLayout[] = [PHONE_LAYOUT];
