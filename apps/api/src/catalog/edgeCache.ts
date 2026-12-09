/*
 * A-023：immutable 公開檔（img、lyrics）放 Workers Cache API（caches.default）。Worker 自己出嘅回應唔會自動入
 * Cloudflare edge cache，冇呢層每個新裝置都要讀一次 R2（Class B 次數同延遲）。
 * - 只 cache `immutable` 而冇 private / no-cache / no-store 嘅回應：catalog.json（max-age=60，會變）永遠唔入
 * - key 只由網址砌（GET、冇 query）：唔跟請求嘅 Origin、If-None-Match 等 header 變
 * - cache 入面淨係 content-type、cache-control、etag；CORS、CSP 等由 routes.ts 嘅 middleware 每個請求喺出口先加，
 *   所以一個 origin 嘅 Access-Control-Allow-Origin 唔會畀第二個 origin 攞到
 * - 冇 ExecutionContext（淨 call worker.fetch 嘅 test）就唔用 cache：寫 cache 一定要經 waitUntil，唔阻住回應
 */
import { ETAG_HEADER } from '../config';

/** 擺入 cache 嘅 header：內容本身嘅屬性，同請求無關 */
export interface ContentHeaders {
    'content-type': string;
    'cache-control': string;
    etag: string;
}

/** 淨要 waitUntil（Hono 同 workers-types 嘅 ExecutionContext 型別唔同，兩個都啱用） */
export interface BackgroundTasks {
    waitUntil: (promise: Promise<unknown>) => void;
}

export type EdgePayload = ReadableStream | string;

export interface EdgeCache {
    /** 冇就 undefined */
    match: () => Promise<Response | undefined>;
    /** 背景寫入 cache；回一個畀今次回應用嘅 payload（stream 會 tee 開兩條） */
    store: (payload: EdgePayload, headers: ContentHeaders) => EdgePayload;
}

const IMMUTABLE_DIRECTIVE = /\bimmutable\b/iu;
const UNCACHEABLE_DIRECTIVE = /\b(?:private|no-cache|no-store)\b/iu;

export const isEdgeCacheable = (cacheControl: string): boolean =>
    IMMUTABLE_DIRECTIVE.test(cacheControl) && !UNCACHEABLE_DIRECTIVE.test(cacheControl);

/** 淨係網址（去咗 query 同 fragment）：檔名已經係內容 hash，query 唔會改內容，亦唔畀人用 query 塞爆 cache */
export const edgeCacheKey = (url: string): Request => {
    const normalized = new URL(url);
    normalized.search = '';
    normalized.hash = '';
    return new Request(normalized.toString(), { method: 'GET' });
};

export const contentHeadersOf = (response: Response): ContentHeaders => ({
    'content-type': response.headers.get('content-type') ?? '',
    'cache-control': response.headers.get('cache-control') ?? '',
    etag: response.headers.get(ETAG_HEADER) ?? '',
});

const put = (key: Request, body: EdgePayload, headers: ContentHeaders): Promise<void> =>
    caches.default.put(key, new Response(body, { headers: { ...headers } })).catch(() => {
        // cache 寫唔到唔影響今次回應，下次再讀 R2 就係
        console.warn('[catalog] edge cache put failed');
    });

export const createEdgeCache = (url: string, context: BackgroundTasks): EdgeCache => {
    const key = edgeCacheKey(url);
    return {
        match: () => caches.default.match(key),
        store: (payload, headers) => {
            if (typeof payload === 'string') {
                context.waitUntil(put(key, payload, headers));
                return payload;
            }
            const [forResponse, forCache] = payload.tee();
            context.waitUntil(put(key, forCache, headers));
            return forResponse;
        },
    };
};
