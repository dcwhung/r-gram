/*
 * 單一來源（Functional Spec CR-021 D183、D185；Technical Spec「CR-021 對技術設計的影響」）：
 * catalog snapshot → packages/catalog resolveSources()。生成 catalog（buildDocument）同 API-063 共用
 */
import {
    CREDIT_FIELDS,
    resolveSources,
    type SourceAlbum,
    type SourceResolution,
    type SourceTrack,
} from '@r-gram/catalog';
import type { AlbumSnapshot, CatalogSnapshot, TrackSnapshot } from './snapshot';

/** 空字串 / 空白 = 冇（validator 唔收空字串，backlog B-005） */
export const orNull = (value: string | null): string | null =>
    value === null || value.trim() === '' ? null : value;

const sourceAlbumOf = (album: AlbumSnapshot): SourceAlbum => ({
    id: album.id,
    category: album.category,
    categoryNo: album.category_no,
});

const sourceTrackOf = (track: TrackSnapshot): SourceTrack => ({
    id: track.id,
    albumId: track.album_id,
    no: track.no,
    title: track.title,
    hasAudio: orNull(track.audio_key) !== null,
    hasLyrics: orNull(track.json_name) !== null,
    hasMv: orNull(track.mv_key) !== null,
    hasCredits: CREDIT_FIELDS.some((field) => orNull(track[field]) !== null),
});

export const resolveSnapshot = (snapshot: CatalogSnapshot): SourceResolution =>
    resolveSources(snapshot.albums.map(sourceAlbumOf), snapshot.tracks.map(sourceTrackOf));
