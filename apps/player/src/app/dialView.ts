/*
 * 轉碟要嘅衍生值（純函數）：刻度每格一隻碟（catalog 次序 = 管理端次序，D47），有收藏先有最尾一格 ♥（Favourites 碟）。
 * Technical Spec「刻度同字母盤」、「CR-013 → 冇收藏就冇 ♥ 碟」：格數 = 專輯數（+ 1 ♥），唔寫死；
 * 冇 ♥ 時真碟鋪滿成條刻度弧（D141，設計稿第 22 版補一 wheelRow、stAngle）。
 */
import {
    type CatalogAlbum,
    type CatalogDocument,
    FAVOURITES_ALBUM_ID,
    mediaUrl,
} from '@r-gram/catalog';
import { coverVariantOf, type CoverVariants, NO_COVER_PICKS } from '../catalog/coverVariants';
import { albumArt, albumTracks, dialAlbums } from '../catalog/selectors';
import type { DiscIdentity } from '../components/disc/discFace';
import { type DiscStyle, discStyleFor, FAVOURITES_DISC } from '../components/disc/discStyle';
import {
    FAVOURITES_ACCENT,
    FAVOURITES_WHEEL_KEY,
    hasFavouritesDisc,
} from '../favourites/favouritesAlbum';
import { t } from '../i18n/t';
import type { StageState } from './stageReducer';

/** ♥ 格嘅標記（字母盤唔畫佢：由旋鈕旁邊嘅 ♥ 負責） */
export const HEART_KEY = FAVOURITES_WHEEL_KEY;

/** 碟面：專輯封面（冇就專輯色），或者 Favourites 碟自己嘅碟面（黑色碟 + logo，T-070） */
export type DiscFaceKind = 'cover' | 'favourites';

export interface DialEntry {
    albumId: string;
    /** 字母盤標記（內容資料 `wheelKey`；♥ 格係 HEART_KEY） */
    key: string;
    /** 畀讀屏：旋鈕嘅 aria-valuetext */
    title: string;
    accent: string;
    /** 揀中嗰張大封面同佢嘅縮圖（CR-005 D56）；冇 = null */
    coverUrl: string | null;
    thumbUrl: string | null;
    face: DiscFaceKind;
    /** 碟款（D123）：按類別；♥ 係紅色圓標黑膠 */
    discStyle: DiscStyle;
    /** 冇封面／封面載入失敗時揀碟面要嘅嘢（T-158；D196–D199）；♥ 碟 = null（D202：唔受影響） */
    identity: DiscIdentity | null;
    /**
     * 唔喺刻度上面（冇收藏嘅 ♥ 碟，D141）：只喺碟疊入面淡出（W-078；設計稿 discs() 嘅 absent）；
     * 旋鈕、字母盤、刻度唔計佢
     */
    absent?: boolean;
}

export interface DialView {
    entries: readonly DialEntry[];
    /** 指針指住邊格（顯示嘅碟） */
    current: number;
    /** 字母盤打開緊（揀緊碟） */
    open: boolean;
    /** 最尾一格係 ♥（Favourites 碟）；冇 = 真碟鋪滿成條刻度弧、♥ 掣收埋（D141） */
    hasHeart: boolean;
    /** 刻度格數 = `entries` 頭幾隻（冇 ♥ 時唔包最尾收埋嘅 ♥ 碟） */
    positions: number;
}

const albumEntry = (
    document: CatalogDocument,
    album: CatalogAlbum,
    covers: CoverVariants,
): DialEntry => {
    const art = albumArt(album, coverVariantOf(covers, album.id));
    const url = (file: string | null) => (file ? mediaUrl(document.imageBase, file) : null);
    return {
        albumId: album.id,
        key: album.wheelKey,
        title: album.title,
        accent: album.accent,
        coverUrl: url(art.cover),
        thumbUrl: url(art.thumb),
        face: 'cover',
        discStyle: discStyleFor(album.category),
        identity: {
            category: album.category,
            title: album.title,
            hasCover: art.cover !== null || art.thumb !== null,
        },
    };
};

/** Favourites 碟（T-070；設計稿 ALBUMS.favourites）：自己嘅碟面、紅色；冇封面 */
const heartEntry = (): DialEntry => ({
    albumId: FAVOURITES_ALBUM_ID,
    key: HEART_KEY,
    title: t('favourites.title'),
    accent: FAVOURITES_ACCENT,
    coverUrl: null,
    thumbUrl: null,
    face: 'favourites',
    discStyle: discStyleFor(FAVOURITES_DISC),
    identity: null,
});

/**
 * `loadedAlbumId` = 唱片機入面嗰隻碟（播放狀態）：♥ 碟喺入面就算冇收藏都留住格，細唱片機搵得到佢。
 * `keepHeart` = 擰緊旋鈕（㩒住未放）而啱啱仲有 ♥ 格：鬆手先收（W-079：刻度唔會喺手指下面變闊）。
 * `document` 要係加咗 Favourites 碟嗰份先有 ♥（冇嗰隻碟 = 冇收藏）
 */
export const dialView = (
    document: CatalogDocument,
    stage: StageState,
    covers: CoverVariants = NO_COVER_PICKS,
    loadedAlbumId: string | null = null,
    keepHeart = false,
): DialView => {
    const favourites = albumTracks(document, FAVOURITES_ALBUM_ID);
    const hasHeart = keepHeart || hasFavouritesDisc(favourites, stage.viewAlbumId, loadedAlbumId);
    const real = dialAlbums(document).map((album) => albumEntry(document, album, covers));
    // ♥ 碟永遠排最尾（設計稿 WHEEL_ROW）；冇 ♥ 格時標住唔喺度，等碟疊淡出佢
    const entries = [...real, hasHeart ? heartEntry() : { ...heartEntry(), absent: true }];
    const current = entries.findIndex((entry) => entry.albumId === stage.viewAlbumId);
    const open = stage.scene === 'discChange';
    const positions = hasHeart ? entries.length : real.length;
    return { entries, current: Math.max(current, 0), open, hasHeart, positions };
};
