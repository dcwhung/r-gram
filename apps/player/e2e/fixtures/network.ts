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
const HTTP_NOT_FOUND = 404;
/** 封面同縮圖都用細圖：E2E 只要載入得到、分得出邊隻碟 */
const COVER_SIDE_PX = 64;
/** 音檔長度：P3b 嘅「播完」流程唔使等太耐 */
export const AUDIO_SECONDS = 3;

/** 播放端用 cors 攞 catalog 同封面（Preload），假主機要答 CORS */
const CORS = { 'Access-Control-Allow-Origin': '*' };

const CATALOG_BODY = JSON.stringify(FAKE_CATALOG);
const AUDIO_BODY = silentWav(AUDIO_SECONDS);
const pngCache = new Map<string, Buffer>();

const pngFor = (colour: string): Buffer => {
    const cached = pngCache.get(colour);
    if (cached) return cached;
    const png = solidPng(COVER_SIDE_PX, colour);
    pngCache.set(colour, png);
    return png;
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
    if (path.startsWith(MEDIA_PATH)) return fulfil(route, 'audio/wav', AUDIO_BODY);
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
