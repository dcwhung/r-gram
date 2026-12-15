/*
 * Hermetic 網絡：
 *   播放端自己（vite preview，baseURL）  → 照行
 *   假主機（.env.e2e）                   → fakeMedia() 答：catalog、封面 PNG、音檔 WAV、MV WebM、歌詞 JSON；其他路徑 404
 *   其他任何外部請求                     → 擋（記低，smoke 會驗冇）
 * 用 context.route：連 popup 同之後開嘅 page 都包埋。
 */
import { readFileSync } from 'node:fs';
import type { BrowserContext, Route } from '@playwright/test';
import {
    coverColour,
    FAKE_CATALOG,
    FEATURED_AUDIO_PATH,
    IMAGE_PATH,
    LYRICS_EXTENSION,
    LYRICS_PATH,
    MEDIA_PATH,
    VIDEO_EXTENSION,
} from './catalog';
import { FAKE_ORIGIN } from './env';
import { silentWav, solidPng } from './media';

const HTTP_OK = 200;
const HTTP_PARTIAL = 206;
const HTTP_NOT_FOUND = 404;
const HTTP_RANGE_NOT_SATISFIABLE = 416;
/** 封面同縮圖都用細圖：E2E 只要載入得到、分得出邊隻碟 */
const COVER_SIDE_PX = 64;
/** 音檔長度：P3b 嘅「播完」流程唔使等太耐 */
export const AUDIO_SECONDS = 3;
/** 有 MV 同歌詞嗰首（FEATURED_TRACK_NO）長啲：歌書、MV 流程同截圖做完之前唔會播完跳去下一首 */
export const FEATURED_AUDIO_SECONDS = 60;

/** 播放端用 cors 攞 catalog 同封面（Preload），假主機要答 CORS */
const CORS = { 'Access-Control-Allow-Origin': '*' };
const AUDIO_TYPE = 'audio/wav';
const VIDEO_TYPE = 'video/webm';

const CATALOG_BODY = JSON.stringify(FAKE_CATALOG);
const AUDIO_BODY = silentWav(AUDIO_SECONDS);
const FEATURED_AUDIO_BODY = silentWav(FEATURED_AUDIO_SECONDS);
/** 音檔大細（byte）：驗 Range 用 */
export const AUDIO_BYTES = AUDIO_BODY.length;
/**
 * 假 MV：60 秒（同第一首音檔一樣長）160 × 90 單色 VP8（每秒 1 格）+ 靜音 Opus（WebM，約 40 KB；入 repo，
 * 因為 Node 自己砌唔到片）。之前得 4 秒：慢機影 mv 格嗰陣片播完、電視收緊，截圖定唔落（CI 偶發）。
 * 重新生成（要 ffmpeg）：
 *   ffmpeg -f lavfi -i "color=c=0x2a6f97:s=160x90:r=1:d=60" -f lavfi -i "anullsrc=r=48000:cl=mono" -t 60 \
 *     -c:v libvpx -b:v 40k -c:a libopus -b:a 6k -shortest -fflags +bitexact -map_metadata -1 mv.webm
 */
const VIDEO_BODY = readFileSync(new URL('./media/mv.webm', import.meta.url));
/** 假歌詞（冇時間標記：直身一欄，唔跟播放時間郁，截圖穩定） */
const LYRICS_LINES = 6;
const LYRICS_BODY = JSON.stringify({
    synced: false,
    lines: Array.from({ length: LYRICS_LINES }, (_, index) => ({
        text: `E2E 假歌詞第 ${index + 1} 行`,
    })),
});
const pngCache = new Map<string, Buffer>();

const pngFor = (colour: string): Buffer => {
    const cached = pngCache.get(colour);
    if (cached) return cached;
    const png = solidPng(COVER_SIDE_PX, colour);
    pngCache.set(colour, png);
    return png;
};

/** `Range: bytes=start-end`／`bytes=start-`／`bytes=-suffix`（淨係一段；多段當冇 Range，答全檔） */
const RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

interface ByteRange {
    start: number;
    /** 包埋呢個 byte（同 `Content-Range` 一樣） */
    end: number;
}

/** 解 Range header：`undefined` = 冇／唔識（答全檔）；`null` = 範圍出界（416） */
const parseRange = (header: string | undefined, size: number): ByteRange | null | undefined => {
    const match = header ? RANGE_PATTERN.exec(header.trim()) : null;
    if (!match) return undefined;
    const [, from = '', to = ''] = match;
    if (from === '' && to === '') return undefined;
    if (from === '') {
        const suffix = Number(to);
        return suffix > 0 ? { start: Math.max(size - suffix, 0), end: size - 1 } : null;
    }
    const start = Number(from);
    const end = to === '' ? size - 1 : Math.min(Number(to), size - 1);
    return start < size && start <= end ? { start, end } : null;
};

/**
 * 音檔同 MV 支援 Range（206 + `Content-Range`、`Accept-Ranges: bytes`）：Chromium 嘅 `<audio>`／`<video>`
 * 要靠佢先 seek 得（P3b 嘅播放流程）
 */
const fulfilMedia = (route: Route, body: Buffer, contentType: string) => {
    const size = body.length;
    const headers = {
        ...CORS,
        'Accept-Ranges': 'bytes',
        // 跨域：唔 expose 嘅話頁面讀唔到呢兩個 header（e2e 驗 Range 用）
        'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Range',
    };
    const range = parseRange(route.request().headers()['range'], size);
    if (range === undefined) {
        return route.fulfill({ status: HTTP_OK, contentType, body, headers });
    }
    if (range === null) {
        return route.fulfill({
            status: HTTP_RANGE_NOT_SATISFIABLE,
            headers: { ...headers, 'Content-Range': `bytes */${size}` },
        });
    }
    return route.fulfill({
        status: HTTP_PARTIAL,
        contentType,
        body: body.subarray(range.start, range.end + 1),
        headers: { ...headers, 'Content-Range': `bytes ${range.start}-${range.end}/${size}` },
    });
};

const fulfil = (route: Route, contentType: string, body: string | Buffer) =>
    route.fulfill({ status: HTTP_OK, contentType, body, headers: CORS });

/** 個別 spec 用 page.route 換走某首歌嘅音檔：答長音檔（FEATURED_AUDIO_SECONDS，支援 Range） */
export const fulfilLongAudio = (route: Route) =>
    fulfilMedia(route, FEATURED_AUDIO_BODY, AUDIO_TYPE);

/** 個別 spec 用 page.route 換走 catalog（catalogOverride.ts）：同假主機一樣嘅 header */
export const fulfilJson = (route: Route, body: string) => fulfil(route, 'application/json', body);

const notFound = (route: Route) =>
    route.fulfill({ status: HTTP_NOT_FOUND, contentType: 'text/plain', body: '', headers: CORS });

/** `mediaBase` 入面嘅檔：`.webm` = MV，有 MV 嗰首 = 長音檔，其他 = 短音檔 */
const fulfilMediaFile = (route: Route, path: string) => {
    if (path.endsWith(VIDEO_EXTENSION)) return fulfilMedia(route, VIDEO_BODY, VIDEO_TYPE);
    const audio = path === FEATURED_AUDIO_PATH ? FEATURED_AUDIO_BODY : AUDIO_BODY;
    return fulfilMedia(route, audio, AUDIO_TYPE);
};

/** 假主機嘅回應（路徑 = catalog 網址、`imageBase`、`mediaBase`、`lyricsBase` 入面嘅檔） */
const fakeMedia = (route: Route, url: URL, catalogPath: string) => {
    const path = decodeURIComponent(url.pathname);
    if (path === catalogPath) return fulfil(route, 'application/json', CATALOG_BODY);
    if (path.startsWith(IMAGE_PATH)) {
        const colour = coverColour(path.slice(IMAGE_PATH.length));
        return colour ? fulfil(route, 'image/png', pngFor(colour)) : notFound(route);
    }
    if (path.startsWith(MEDIA_PATH)) return fulfilMediaFile(route, path);
    if (path.startsWith(LYRICS_PATH) && path.endsWith(LYRICS_EXTENSION)) {
        return fulfil(route, 'application/json', LYRICS_BODY);
    }
    return notFound(route);
};

export interface NetworkLog {
    /** 假主機答過嘅路徑（驗 app 真係用咗假 catalog） */
    served: string[];
    /** 被擋嘅外部網址（測試完驗係空） */
    blocked: string[];
}

/** 裝 route；回傳記錄（之後嘅請求會繼續寫入） */
export const routeHermetic = async (
    context: BrowserContext,
    appOrigin: string,
    catalogPath: string,
): Promise<NetworkLog> => {
    const log: NetworkLog = { served: [], blocked: [] };
    await context.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin === appOrigin) return route.continue();
        if (url.origin === FAKE_ORIGIN) {
            log.served.push(url.pathname);
            return fakeMedia(route, url, catalogPath);
        }
        log.blocked.push(url.href);
        return route.abort('blockedbyclient');
    });
    return log;
};
