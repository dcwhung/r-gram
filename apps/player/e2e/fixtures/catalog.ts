/*
 * 假 catalog（Technical Spec D64：播放端嘅假 catalog 用參考資料）：`apps/api/seed/*.json` 經 `seedToCatalog()`，
 * 再補封面同音檔，base 網址全部指去假主機（`.env.e2e`）。載入時用播放端同一個 validator 驗一次：驗唔過即刻 throw，
 * 唔會等到 Preload 先見到「未能載入」。
 */
import { readFileSync } from 'node:fs';
import {
    type CatalogAlbum,
    type CatalogDocument,
    parseCatalogDocument,
    seedToCatalog,
    type SeedCredits,
    type SeedDiscography,
    type SeedTrack,
} from '@r-gram/catalog';
import { APP_DIR, FAKE_ORIGIN } from './env';
import { HUE_TURN, hueColour } from './media';

/** 假主機上面嘅路徑（同 Worker 嘅 `/catalog/v1/*` 一樣，Service Worker 嘅 cache 規則對得上） */
export const IMAGE_PATH = '/catalog/v1/img/';
export const LYRICS_PATH = '/catalog/v1/lyrics/';
export const MEDIA_PATH = '/media/';
export const AUDIO_EXTENSION = '.wav';
export const VIDEO_EXTENSION = '.webm';
export const LYRICS_EXTENSION = '.json';
export const IMAGE_EXTENSION = '.png';

const GENERATED_AT = '2026-12-01T00:00:00.000Z';
const TRACK_NO_DIGITS = 2;

const readSeed = <T>(name: string): T =>
    JSON.parse(readFileSync(`${APP_DIR}/../api/seed/${name}`, 'utf8')) as T;

/** 主頁一開就見到嘅碟（seed 排第一）入面有 MV 同歌詞嗰首（P3b 嘅歌書、MV 流程同截圖） */
export const FEATURED_TRACK_NO = 1;

const fileStem = (albumId: string, no: number) =>
    `${albumId}/${String(no).padStart(TRACK_NO_DIGITS, '0')}`;

/** 每首歌都有音檔（`<碟 id>/<歌號>.wav`）；淨係第一隻碟嘅 FEATURED_TRACK_NO 有 MV（`.webm`） */
const mediaFor = (firstAlbumId: string) => (albumId: string, track: SeedTrack) => ({
    audio: `${fileStem(albumId, track.no)}${AUDIO_EXTENSION}`,
    mv:
        albumId === firstAlbumId && track.no === FEATURED_TRACK_NO
            ? `${fileStem(albumId, track.no)}${VIDEO_EXTENSION}`
            : null,
});

/** 每隻碟一隻色（色相平均分），封面 PNG 用同一隻色 */
const accentsFor = (discography: SeedDiscography): Record<string, string> =>
    Object.fromEntries(
        discography.albums.map((album, index, all) => [
            album.id,
            hueColour((index * HUE_TURN) / all.length),
        ]),
    );

const withCovers = (album: CatalogAlbum): CatalogAlbum => ({
    ...album,
    cover: `${album.id}${IMAGE_EXTENSION}`,
    thumb: `${album.id}-thumb${IMAGE_EXTENSION}`,
});

/** 第一隻碟嘅 FEATURED_TRACK_NO 有歌詞檔（`seedToCatalog` 一律畀 null） */
const withLyrics = (album: CatalogAlbum, index: number): CatalogAlbum =>
    index > 0
        ? album
        : {
              ...album,
              tracks: album.tracks.map((track) =>
                  track.no === FEATURED_TRACK_NO
                      ? { ...track, lyrics: `${fileStem(album.id, track.no)}${LYRICS_EXTENSION}` }
                      : track,
              ),
          };

/** seed 入面排第一嘅碟（主頁一開就係佢） */
const firstAlbumId = (discography: SeedDiscography): string => {
    const [first] = [...discography.albums].sort((a, b) => a.order - b.order);
    if (!first) throw new Error('Seed discography has no albums');
    return first.id;
};

const buildCatalog = (): CatalogDocument => {
    const discography = readSeed<SeedDiscography>('discography.json');
    const document = seedToCatalog(discography, readSeed<SeedCredits>('credits.json'), {
        generatedAt: GENERATED_AT,
        mediaBase: `${FAKE_ORIGIN}${MEDIA_PATH}`,
        imageBase: `${FAKE_ORIGIN}${IMAGE_PATH}`,
        lyricsBase: `${FAKE_ORIGIN}${LYRICS_PATH}`,
        accents: accentsFor(discography),
        mediaFor: mediaFor(firstAlbumId(discography)),
    });
    return { ...document, albums: document.albums.map(withCovers).map(withLyrics) };
};

const validated = (document: CatalogDocument): CatalogDocument => {
    const parsed = parseCatalogDocument(document);
    if (!parsed.ok) {
        throw new Error(`Fake catalog is invalid: ${JSON.stringify(parsed.errors.slice(0, 3))}`);
    }
    return parsed.document;
};

/** 成個 E2E run 共用一份（每個 worker 砌一次） */
export const FAKE_CATALOG: CatalogDocument = validated(buildCatalog());

/** 有 MV 同歌詞嗰隻碟同嗰首歌（第一隻碟） */
export const FEATURED_ALBUM = FAKE_CATALOG.albums[0] as CatalogAlbum;

/** 一首歌喺假主機嘅音檔路徑（`/media/<碟 id>/<歌號>.wav`） */
export const audioPathFor = (albumId: string, no: number) =>
    `${MEDIA_PATH}${fileStem(albumId, no)}${AUDIO_EXTENSION}`;

/** 一首歌喺假主機嘅 MV 路徑（`/media/<碟 id>/<歌號>.webm`） */
export const videoPathFor = (albumId: string, no: number) =>
    `${MEDIA_PATH}${fileStem(albumId, no)}${VIDEO_EXTENSION}`;

/** 有 MV 同歌詞嗰首嘅音檔路徑（network.ts 畀佢長啲嘅 WAV） */
export const FEATURED_AUDIO_PATH = audioPathFor(FEATURED_ALBUM.id, FEATURED_TRACK_NO);

/** 封面檔名（`<id>.png`、`<id>-thumb.png`）→ 專輯色；唔係 catalog 入面嘅檔 = undefined */
export const coverColour = (fileName: string): string | undefined =>
    FAKE_CATALOG.albums.find((album) => album.cover === fileName || album.thumb === fileName)
        ?.accent;
