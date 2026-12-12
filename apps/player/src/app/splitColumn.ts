/*
 * Duo 分欄歌單欄要嘅值（純函數；CR-030 T-091d、T-167d；設計稿 COLUMN_ALWAYS、showsColumn()、panelMetrics()、
 * TRACKLIST.topAway）。打開・橫左屏位夠，一直列出顯示緊嘅碟嘅歌（`columnAlways`），MV 開住先冇；打開・直機蓋
 * 幾時出跟手機（holding.ts showsColumn：揀咗歌就收埋）。行同手機一樣（heldTracksView trackRow）
 */
import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { t } from '../i18n/t';
import type { HeldTracksLayout, StageLayout } from '../stage/layouts';
import type { SplitControlsLayout } from '../stage/layouts/splitTypes';
import { trackRow, type TrackColumnView } from './heldTracksView';
import type { HomeView } from './homeView';

/** 分欄歌單欄嘅版面：打開・橫左屏有 `columnAlways`（SPLIT_CONTROLS）；打開・直冇（跟手機） */
export type GridColumnLayout = StageLayout & Partial<Pick<SplitControlsLayout, 'columnAlways'>>;

/** 欄出唔出：打開・橫左屏一直出（MV 開住 splitColumnView 自己收）；其他跟手機歌單欄（`trackColumn`） */
export const gridShown = (view: Pick<HomeView, 'trackColumn'>, layout: GridColumnLayout): boolean =>
    layout.columnAlways === true || view.trackColumn !== null;

/** 欄要嘅主頁值（淨係呢幾樣變先要重新整欄） */
export type SplitColumnSource = Pick<HomeView, 'album' | 'accent' | 'mvOpen'> & {
    dial: Pick<HomeView['dial'], 'open'>;
};

export const splitColumnView = (view: SplitColumnSource): TrackColumnView | null => {
    const { album } = view;
    if (!album || view.mvOpen) return null;
    return {
        albumId: album.id,
        accent: view.accent,
        rows: album.tracks.map(trackRow),
        emptyText: t(album.id === FAVOURITES_ALBUM_ID ? 'favourites.empty' : 'list.empty'),
        dialOpen: view.dial.open,
    };
};

/**
 * 欄頂（設計稿 panelMetrics()）：拎住另一隻碟而版面有 `topAway`（打開・直）就讓位畀細唱片機，字母盤開住都一樣；
 * 左上有歌名（顯示緊載入嘅碟，或者弧線歌單開住、框入面嗰首）就喺歌名下面（topSong）；字母盤開住、拎住另一隻碟
 * 冇歌名，貼返碟名。冇分欄 = 照舊 `top`
 */
export const gridTop = (view: HomeView, column: HeldTracksLayout): number => {
    if (view.holding && column.topAway !== undefined) return column.topAway;
    const songShown = (view.track !== null || view.listOpen) && !view.holding && !view.dial.open;
    return songShown && column.grid ? column.grid.topSong : column.top;
};
