/*
 * Duo 打開・橫左屏嘅分欄歌單欄要嘅值（純函數；CR-030 T-091d；設計稿 SPLIT_CONTROLS.COLUMN_ALWAYS、
 * showsColumn()、panelMetrics()）。手機歌單欄揀咗歌就收埋（holding.ts showsColumn）；打開・橫左屏位夠，
 * 一直列出顯示緊嘅碟嘅歌，MV 開住先冇。行同手機一樣（heldTracksView trackRow）
 */
import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { t } from '../i18n/t';
import type { HeldTracksLayout } from '../stage/layouts';
import { trackRow, type TrackColumnView } from './heldTracksView';
import type { HomeView } from './homeView';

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
 * 欄頂（設計稿 panelMetrics() 嘅 topSong）：左上有歌名（顯示緊載入嘅碟，或者弧線歌單開住、框入面嗰首）
 * 就喺歌名下面；字母盤開住、拎住另一隻碟冇歌名，貼返碟名。冇分欄 = 照舊 `top`
 */
export const gridTop = (view: HomeView, column: HeldTracksLayout): number => {
    const songShown = (view.track !== null || view.listOpen) && !view.holding && !view.dial.open;
    return songShown && column.grid ? column.grid.topSong : column.top;
};
