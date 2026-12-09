/*
 * 一隻碟揀中嗰張封面嘅網址（CR-005 D56；A-017）：轉碟（`dialView`）同主頁（`homeView`）共用。
 * 大封面同縮圖一定係同一張（`albumArt`）；冇就 null。
 */
import { type CatalogAlbum, type CatalogDocument, mediaUrl } from '@r-gram/catalog';
import { coverVariantOf, type CoverVariants } from './coverVariants';
import { albumArt } from './selectors';

export interface AlbumCoverUrls {
    coverUrl: string | null;
    thumbUrl: string | null;
    /** 有大封面或者縮圖（冇就用碟款畫碟面，T-158） */
    hasCover: boolean;
}

export const albumCoverUrls = (
    document: CatalogDocument,
    album: CatalogAlbum,
    covers: CoverVariants,
): AlbumCoverUrls => {
    const art = albumArt(album, coverVariantOf(covers, album.id));
    const url = (file: string | null) => (file ? mediaUrl(document.imageBase, file) : null);
    return {
        coverUrl: url(art.cover),
        thumbUrl: url(art.thumb),
        hasCover: art.cover !== null || art.thumb !== null,
    };
};
