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
import { hueColour } from './media';

/** 假主機上面嘅路徑（同 Worker 嘅 `/catalog/v1/*` 一樣，Service Worker 嘅 cache 規則對得上） */
export const IMAGE_PATH = '/catalog/v1/img/';
export const LYRICS_PATH = '/catalog/v1/lyrics/';
export const MEDIA_PATH = '/media/';
export const AUDIO_EXTENSION = '.wav';
export const IMAGE_EXTENSION = '.png';

const GENERATED_AT = '2026-12-01T00:00:00.000Z';
const HUE_TURN = 360;
const TRACK_NO_DIGITS = 2;

const readSeed = <T>(name: string): T =>
    JSON.parse(readFileSync(`${APP_DIR}/../api/seed/${name}`, 'utf8')) as T;

/** 每首歌都有音檔（`<碟 id>/<歌號>.wav`）；MV 留畀 P3b 嘅流程 */
const audioFor = (albumId: string, track: SeedTrack) => ({
    audio: `${albumId}/${String(track.no).padStart(TRACK_NO_DIGITS, '0')}${AUDIO_EXTENSION}`,
    mv: null,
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

const buildCatalog = (): CatalogDocument => {
    const discography = readSeed<SeedDiscography>('discography.json');
    const document = seedToCatalog(discography, readSeed<SeedCredits>('credits.json'), {
        generatedAt: GENERATED_AT,
        mediaBase: `${FAKE_ORIGIN}${MEDIA_PATH}`,
        imageBase: `${FAKE_ORIGIN}${IMAGE_PATH}`,
        lyricsBase: `${FAKE_ORIGIN}${LYRICS_PATH}`,
        accents: accentsFor(discography),
        mediaFor: audioFor,
    });
    return { ...document, albums: document.albums.map(withCovers) };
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

/** 封面檔名（`<id>.png`、`<id>-thumb.png`）→ 專輯色；唔係 catalog 入面嘅檔 = undefined */
export const coverColour = (fileName: string): string | undefined =>
    FAKE_CATALOG.albums.find((album) => album.cover === fileName || album.thumb === fileName)
        ?.accent;
