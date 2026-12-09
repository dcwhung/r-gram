/*
 * API-035 POST /api/sync/removals（T-105；Functional Spec D73、D76；Technical Spec API-035）：管理員確認咗嘅移除。
 * 驗形狀（400）→ 逐項：D1 對唔對得上（冇 = NOT_FOUND；連結唔係確認嗰個 = STALE）→ 再對 bucket
 *（list 唔齊 = STALE；檔或者資料夾仍然喺度 = STILL_PRESENT，唔刪）→ 刪專輯／刪歌／清連結／清封面 → 逐項回結果。
 * 一項出 exception = 嗰項 INTERNAL，其他照做。有刪到嘢先經 api/afterWrite.ts 生成 catalog；
 * 冇人用嘅歌詞檔等生成成功先刪（W-021、backlog B-048）。永遠唔刪媒體 bucket 嘅檔
 */
import { singleNumberOf } from '@r-gram/catalog';
import type { Context } from 'hono';
import { findAlbum } from '../albums/store';
import type { AppEnv } from '../app';
import { SYNC_REMOVALS_BODY_MAX_CHARS } from '../config';
import { BODY_TOO_LARGE, readBoundedJsonObject } from '../lib/http';
import { guardItem } from '../media/applyGuard';
import { dropLyricsLater } from '../tracks/lyricsCleanup';
import {
    failedItem,
    syncError,
    syncNotAnObject,
    syncValidationError,
    type FailedItem,
} from './errors';
import {
    hasFile,
    keepsTrackFile,
    removalContext,
    type ListedTrack,
    type RemovalContext,
} from './removalContext';
import { readRemovals, type RemovalItem } from './removalShape';
import {
    clearCover,
    clearTrackFile,
    deleteAlbum,
    deleteTrack,
    findRemovalTrack,
    type RemovalTrack,
    type TrackFileKind,
} from './removalStore';

type Result = { ok: true } | FailedItem;

const DONE: Result = { ok: true };

type Handler = (c: Context<AppEnv>, context: RemovalContext, item: RemovalItem) => Promise<Result>;

const removeAlbum: Handler = async (c, context, item) => {
    const album = await findAlbum(c.env.DB, item.albumId);
    if (!album) return failedItem('NOT_FOUND');
    const root = await context.root();
    if (root.truncated) return failedItem('STALE');
    if (root.folders.some(({ id }) => id === album.id)) return failedItem('STILL_PRESENT');
    dropLyricsLater(c, await deleteAlbum(c.env.DB, album.id));
    return DONE;
};

const trackOf = async (c: Context<AppEnv>, item: RemovalItem): Promise<RemovalTrack | null> => {
    const track = await findRemovalTrack(c.env.DB, item.trackId ?? '');
    return track && track.album_id === item.albumId ? track : null;
};

/** review W-094：有年份、序號嘅單曲按佢對曲目表（待移除時歌號已經係暫用歌號）；其他按歌號 */
const isListed = (line: ListedTrack, { year, seq, no }: RemovalTrack): boolean =>
    year !== null && seq !== null ? line.year === year && line.seq === seq : line.no === no;

const removeTrack: Handler = async (c, context, item) => {
    const track = await trackOf(c, item);
    if (!track) return failedItem('NOT_FOUND');
    if ((await context.folder(track.folder)).truncated) return failedItem('STALE');
    const listed = await context.listedTracks(track.folder, track.info_used === 1, track.category);
    if (!listed) return failedItem('STALE');
    if (listed.some((line) => isListed(line, track))) return failedItem('STILL_PRESENT');
    await deleteTrack(c.env.DB, track.id);
    dropLyricsLater(c, [track.json_name]);
    return DONE;
};

/** CR-022：單曲以「年份 + 序號」認檔（其他類別用檔名開頭歌號） */
const trackNumberOf = ({ category, year, seq, no }: RemovalTrack) =>
    category === 'single' && year !== null && seq !== null
        ? singleNumberOf({ year, seq }, no)
        : undefined;

const LINK: Readonly<Record<TrackFileKind, keyof RemovalTrack>> = {
    audio: 'audio_key',
    mv: 'mv_key',
    text: 'text_key',
};

const clearFile =
    (kind: TrackFileKind): Handler =>
    async (c, context, item) => {
        const track = await trackOf(c, item);
        if (!track) return failedItem('NOT_FOUND');
        if (track[LINK[kind]] !== item.key) return failedItem('STALE');
        const listing = await context.folder(track.folder);
        if (listing.truncated) return failedItem('STALE');
        const numberOf = trackNumberOf(track);
        if (keepsTrackFile(listing.files, { kind, no: track.no, key: item.key ?? '', numberOf }))
            return failedItem('STILL_PRESENT');
        if (!(await clearTrackFile(c.env.DB, track, kind, item.key ?? '')))
            return failedItem('STALE');
        if (kind !== 'mv') dropLyricsLater(c, [track.json_name]);
        return DONE;
    };

const removeCover: Handler = async (c, context, item) => {
    const album = await findAlbum(c.env.DB, item.albumId);
    const slot = item.slot ?? 'cover';
    if (!album) return failedItem('NOT_FOUND');
    const listing = await context.folder(album.folder);
    if (listing.truncated) return failedItem('STALE');
    if (hasFile(listing.files, slot)) return failedItem('STILL_PRESENT');
    return (await clearCover(c.env.DB, album.id, slot)) ? DONE : failedItem('STALE');
};

const HANDLERS: Readonly<Record<RemovalItem['kind'], Handler>> = {
    album: removeAlbum,
    track: removeTrack,
    audio: clearFile('audio'),
    mv: clearFile('mv'),
    text: clearFile('text'),
    cover: removeCover,
};

/** 結果帶返項目嘅身份（唔帶 key） */
const echo = ({ kind, albumId, trackId, slot }: RemovalItem) => ({
    kind,
    albumId,
    ...(trackId !== undefined && { trackId }),
    ...(slot !== undefined && { slot }),
});

export const removalsRoute = async (c: Context<AppEnv>) => {
    // B-082 ②：同 API-017 一樣有上限，未 parse 就擋
    const raw = await readBoundedJsonObject(c, SYNC_REMOVALS_BODY_MAX_CHARS);
    if (raw === BODY_TOO_LARGE) return syncError(c, 'bodyTooLarge');
    if (!raw) return syncNotAnObject(c);
    const read = readRemovals(raw);
    if ('issues' in read) return syncValidationError(c, read.issues);
    const context = removalContext(c.env);
    const results = [];
    for (const item of read.items) {
        const run = () => HANDLERS[item.kind](c, context, item);
        results.push({ ...echo(item), ...(await guardItem(run, failedItem('INTERNAL'))) });
    }
    const applied = results.filter(({ ok }) => ok).length;
    if (applied === 0) c.set('skipPostWrite', true);
    return c.json({ results, applied });
};
