/*
 * 重開 app 去邊（純函數；Functional Spec D12、US-002，CR-007 D76 嘅講法；backlog B-034、B-080 ④；T-062）：
 * 續播記錄嘅碟仲喺 catalog = 返去嗰隻碟；嗰首歌仲喺（而且播得）= 連歌一齊回復（唔自動播）；
 * 歌冇咗 = 嗰隻碟、未揀歌；碟冇咗、或者 Favourites 碟冇收藏 = 冇計劃（同第一次開 app 一樣，開第一隻碟）。
 * Favourites 碟要記低 ♥ 返去邊隻真專輯：首歌原本嗰隻碟；歌已經被刪就第一隻碟。
 */
import { type CatalogAlbum, type CatalogDocument, FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { dialAlbums, findAlbum, findTrack, isPlayable } from '../catalog/selectors';
import type { ResumeRecord } from '../playback/resume';

export interface ResumePlan {
    albumId: string;
    /** 回復嘅歌；null = 未揀歌 */
    trackId: string | null;
    /** 只喺 Favourites 碟先有：再㩒 ♥ 返去嘅碟 */
    previousAlbumId: string | null;
}

const playableTrackOf = (album: CatalogAlbum, trackId: string): string | null => {
    const track = album.tracks.find((candidate) => candidate.id === trackId);
    return track && isPlayable(track) ? track.id : null;
};

/** ♥ 返去嘅碟：首歌原本嗰隻碟（佢仲喺 catalog），否則第一隻碟 */
const returnAlbumOf = (document: CatalogDocument, trackId: string): string | null => {
    const origin = findTrack(document, trackId)?.album;
    const real = origin && origin.id !== FAVOURITES_ALBUM_ID ? origin : dialAlbums(document)[0];
    return real?.id ?? null;
};

/** `document` 要係加咗 Favourites 碟嗰份（useFavourites） */
export const resumePlan = (
    document: CatalogDocument,
    record: ResumeRecord | null,
): ResumePlan | null => {
    const album = record && findAlbum(document, record.albumId);
    if (!record || !album) return null;
    const onFavourites = album.id === FAVOURITES_ALBUM_ID;
    if (onFavourites && album.tracks.length === 0) return null;
    return {
        albumId: album.id,
        trackId: playableTrackOf(album, record.trackId),
        previousAlbumId: onFavourites ? returnAlbumOf(document, record.trackId) : null,
    };
};
