/*
 * Hermetic 網絡：
 *   播放端自己（vite preview，baseURL）  → 照行
 *   假主機（.env.e2e）                   → fakeMedia() 答：catalog、封面 PNG、音檔 WAV；其他路徑 404
 *   其他任何外部請求                     → 擋（記低，smoke 會驗冇）
 * 用 context.route：連 popup 同之後開嘅 page 都包埋。
 */
import type { BrowserContext, Route } from '@playwright/test';
import { coverColour, FAKE_CATALOG, IMAGE_PATH, MEDIA_PATH } from './catalog';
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

/** 播放端用 cors 攞 catalog 同封面（Preload），假主機要答 CORS */
const CORS = { 'Access-Control-Allow-Origin': '*' };
const AUDIO_TYPE = 'audio/wav';

const CATALOG_BODY = JSON.stringify(FAKE_CATALOG);
const AUDIO_BODY = silentWav(AUDIO_SECONDS);
/** 音檔大細（byte）：驗 Range 用 */
export const AUDIO_BYTES = AUDIO_BODY.length;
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
 * 音檔支援 Range（206 + `Content-Range`、`Accept-Ranges: bytes`）：Chromium 嘅 `<audio>` 要靠佢先 seek 得
 *（P3b 嘅播放流程）
 */
const fulfilAudio = (route: Route, body: Buffer) => {
    const size = body.length;
    const headers = {
        ...CORS,
        'Accept-Ranges': 'bytes',
        // 跨域：唔 expose 嘅話頁面讀唔到呢兩個 header（e2e 驗 Range 用）
        'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Range',
    };
    const range = parseRange(route.request().headers()['range'], size);
    if (range === undefined) {
        return route.fulfill({ status: HTTP_OK, contentType: AUDIO_TYPE, body, headers });
    }
    if (range === null) {
        return route.fulfill({
            status: HTTP_RANGE_NOT_SATISFIABLE,
            headers: { ...headers, 'Content-Range': `bytes */${size}` },
        });
    }
    return route.fulfill({
        status: HTTP_PARTIAL,
        contentType: AUDIO_TYPE,
        body: body.subarray(range.start, range.end + 1),
        headers: { ...headers, 'Content-Range': `bytes ${range.start}-${range.end}/${size}` },
    });
};

const fulfil = (route: Route, contentType: string, body: string | Buffer) =>
    route.fulfill({ status: HTTP_OK, contentType, body, headers: CORS });

const notFound = (route: Route) =>
    route.fulfill({ status: HTTP_NOT_FOUND, contentType: 'text/plain', body: '', headers: CORS });

/** 假主機嘅回應（路徑 = catalog 網址、`imageBase`、`mediaBase` 入面嘅檔） */
const fakeMedia = (route: Route, url: URL, catalogPath: string) => {
    const path = decodeURIComponent(url.pathname);
    if (path === catalogPath) return fulfil(route, 'application/json', CATALOG_BODY);
    if (path.startsWith(IMAGE_PATH)) {
        const colour = coverColour(path.slice(IMAGE_PATH.length));
        return colour ? fulfil(route, 'image/png', pngFor(colour)) : notFound(route);
    }
    if (path.startsWith(MEDIA_PATH)) return fulfilAudio(route, AUDIO_BODY);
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
