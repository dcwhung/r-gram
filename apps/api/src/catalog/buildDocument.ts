/*
 * D1 資料 → catalog 文件（Technical Spec API-070；packages/catalog 嘅 CatalogDocument）。
 * - 全部專輯同歌（CR-003：冇上下架）；冇歌嘅專輯照出（D39）；冇音檔嘅歌照出，audio = null（D11）
 * - 空字串 / 空白轉 null（validator 唔收空字串，backlog B-005）
 * - CR-007（Technical Spec「內容檔」）：冇 label、subtitle；wheelKey = wheelKeyFor(碟名)；專輯次序 = albumOrder()；
 *   冇音檔嘅歌（灰色行）照出，佢嘅 mv、lyrics、credits 一律 null（D54：冇音檔唔匯入文字同 MV）
 * - CR-006（Functional Spec D63、D44）：專輯只有年份（直接輸入嘅值），冇發行日期、冇自由文字類型
 * - audio / mv 係媒體 bucket（rb-discography）嘅 key 原文，cover / thumb / lyrics 係檔名：播放端用 mediaUrl(base, key) 逐段 encode
 * - CR-005（D55）：第二張封面 cover2 / thumb2 一律出（冇 = null，同第一張一樣嘅寫法；validator 亦收冇呢兩個欄嘅舊 document）
 * - CR-021（D183、D185、D186）：音檔、歌詞、曲詞編監用 resolveSources() 揀嘅來源歌（自己有 = 自己）；MV 只用自己嘅；
 *   現場歌（isLiveSong）而歌詞有時間標記 → `<name>.plain.json`
 * 呢度唔驗證：rebuild.ts 寫入之前一定行 parseCatalogDocument()
 */
import {
    CATALOG_VERSION,
    CREDIT_FIELDS,
    isLiveSong,
    wheelKeyFor,
    type CatalogAlbum,
    type CatalogDocument,
    type CatalogTrack,
    type TrackCredits,
    type TrackSources,
} from '@r-gram/catalog';
import { byAlbumOrder } from '../albums/rows';
import { IMAGE_PUBLIC_PATH, LYRICS_PUBLIC_PATH } from '../config';
import type { Env } from '../env';
import { plainLyricsName } from './lyricsName';
import { orNull, resolveSnapshot } from './sharedSources';
import type { AlbumSnapshot, CatalogSnapshot, TrackSnapshot } from './snapshot';

/** 文件除咗 generatedAt 之外嘅內容：hash 只計呢部分（時間唔同唔算改咗） */
export type CatalogContent = Omit<CatalogDocument, 'generatedAt'>;

type Bases = Pick<CatalogDocument, 'mediaBase' | 'imageBase' | 'lyricsBase'>;

export const catalogBases = (env: Pick<Env, 'MEDIA_BASE' | 'WORKER_ORIGIN'>): Bases => ({
    mediaBase: env.MEDIA_BASE,
    imageBase: `${env.WORKER_ORIGIN}${IMAGE_PUBLIC_PATH}`,
    lyricsBase: `${env.WORKER_ORIGIN}${LYRICS_PUBLIC_PATH}`,
});

/** 每首歌嘅來源（resolveSources）同按 id 搵歌 */
interface TrackContext {
    byId: Map<string, TrackSnapshot>;
    sources: Map<string, TrackSources>;
}

const sourceOf = (context: TrackContext, id: string | null | undefined) =>
    id ? context.byId.get(id) : undefined;

/** 四個欄都冇（或者冇來源）→ null */
const creditsOf = (track: TrackSnapshot | undefined): TrackCredits | null => {
    if (!track) return null;
    const credits = Object.fromEntries(
        CREDIT_FIELDS.map((field) => [field, orNull(track[field])]),
    ) as unknown as TrackCredits;
    return CREDIT_FIELDS.some((field) => credits[field] !== null) ? credits : null;
};

/** 現場歌而歌詞有時間標記 → 純文字版（D186） */
const lyricsOf = (track: TrackSnapshot | undefined, live: boolean): string | null => {
    const name = orNull(track?.json_name ?? null);
    return name !== null && live && track?.synced === 1 ? plainLyricsName(name) : name;
};

const GREY_ROW = { credits: null, mv: null, lyrics: null } as const;

const toTrack = (
    track: TrackSnapshot,
    album: AlbumSnapshot,
    context: TrackContext,
): CatalogTrack => {
    const ids = { id: track.id, no: track.no, title: track.title };
    const sources = context.sources.get(track.id);
    const audioSource = sourceOf(context, sources?.audio);
    if (!sources || !audioSource) return { ...ids, ...GREY_ROW, audio: null };
    const live = isLiveSong(album.category, track.title);
    return {
        ...ids,
        credits: creditsOf(sourceOf(context, sources.credits)),
        audio: orNull(audioSource.audio_key),
        mv: audioSource === track ? orNull(track.mv_key) : null,
        lyrics: lyricsOf(sourceOf(context, sources.lyrics), live),
    };
};

const toAlbum = (
    album: AlbumSnapshot,
    tracks: readonly TrackSnapshot[],
    context: TrackContext,
): CatalogAlbum => ({
    id: album.id,
    title: album.title,
    wheelKey: wheelKeyFor(album.title),
    year: album.year,
    category: album.category,
    categoryNo: album.category_no,
    accent: album.accent,
    cover: orNull(album.cover),
    thumb: orNull(album.thumb),
    cover2: orNull(album.cover2),
    thumb2: orNull(album.thumb2),
    tracks: tracks.map((track) => toTrack(track, album, context)),
});

/** 歌按專輯分組（snapshot 已按歌號排好） */
const tracksByAlbum = (tracks: readonly TrackSnapshot[]): Map<string, TrackSnapshot[]> => {
    const grouped = new Map<string, TrackSnapshot[]>();
    for (const track of tracks) {
        grouped.set(track.album_id, [...(grouped.get(track.album_id) ?? []), track]);
    }
    return grouped;
};

export const buildContent = (snapshot: CatalogSnapshot, bases: Bases): CatalogContent => {
    const grouped = tracksByAlbum(snapshot.tracks);
    const context: TrackContext = {
        byId: new Map(snapshot.tracks.map((track) => [track.id, track])),
        sources: resolveSnapshot(snapshot).sources,
    };
    return {
        version: CATALOG_VERSION,
        ...bases,
        albums: [...snapshot.albums]
            .sort(byAlbumOrder)
            .map((album) => toAlbum(album, grouped.get(album.id) ?? [], context)),
    };
};

/** 加生成時間；key 次序同 API-070 嘅例子一樣 */
export const buildDocument = (content: CatalogContent, generatedAt: string): CatalogDocument => {
    const { version, ...rest } = content;
    return { version, generatedAt, ...rest };
};
