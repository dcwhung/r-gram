/*
 * 單一來源嘅候選（Functional Spec CR-021 D183、D185）：每首歌連佢張碟、類別同 key，
 * 按專輯次序（albumOrder：類別 → 序號 → id）再按歌號排好，同 key 嘅放埋一組
 */
import { albumOrder } from '../schema/releaseCategory';
import { isLiveSong, sourceKey } from './songTag';
import type { SourceAlbum, SourceTrack } from './types';

export interface Song {
    track: SourceTrack;
    album: SourceAlbum;
    live: boolean;
    key: string;
}

const folderOf = ({ id, category, categoryNo }: SourceAlbum) => ({ id, category, categoryNo });

const bySongOrder = (a: Song, b: Song): number =>
    albumOrder(folderOf(a.album), folderOf(b.album)) || a.track.no - b.track.no;

/** 專輯唔喺 `albums` 嘅歌略過 */
export const songsOf = (albums: readonly SourceAlbum[], tracks: readonly SourceTrack[]): Song[] => {
    const albumById = new Map(albums.map((album) => [album.id, album]));
    const songs: Song[] = [];
    for (const track of tracks) {
        const album = albumById.get(track.albumId);
        if (!album) continue;
        const live = isLiveSong(album.category, track.title);
        songs.push({ track, album, live, key: sourceKey(track.title) });
    }
    return songs.sort(bySongOrder);
};

/** 同 key 一組（組內次序 = 歌嘅次序） */
export const groupByKey = (songs: readonly Song[]): Map<string, Song[]> => {
    const groups = new Map<string, Song[]>();
    for (const song of songs) groups.set(song.key, [...(groups.get(song.key) ?? []), song]);
    return groups;
};

/** 音檔候選：其他碟、同類（錄音室／現場）、有自己音檔 */
export const audioCandidates = (song: Song, group: readonly Song[]): Song[] =>
    group.filter(
        (other) =>
            other.album.id !== song.album.id && other.live === song.live && other.track.hasAudio,
    );

type TextField = 'hasLyrics' | 'hasCredits';

/** 歌詞／曲詞編監：自己 → 音檔來源 → 同 key 有呢樣嘢嘅其他歌（錄音室先，再按次序） */
export const textSource = (song: Song, audio: Song, group: readonly Song[], field: TextField) => {
    if (song.track[field]) return song;
    if (audio.track[field]) return audio;
    const others = group.filter((other) => other !== song && other.track[field]);
    return others.find((other) => !other.live) ?? others[0] ?? null;
};
