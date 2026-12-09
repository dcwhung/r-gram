/*
 * /catalog/v1/*：由 private bucket rb-discography-catalog 出公開內容（唔使 session）。
 * - API-070 catalog.json（T-026）：max-age=60；ETag = 內容 hash（生成時寫入 R2 customMetadata）；未生成過 → 404 NOT_READY
 * - API-071 img/<16 hex>.<webp|jpg|png>（T-024）、API-072 lyrics/<16 hex>.json（T-026）：內容 hash 檔名 → immutable
 * - CR-021（D186）：lyrics/<16 hex>.plain.json = 同一個檔即時去咗時間標記；ETag 加 `-plain`，一樣 immutable
 * 檔名唔啱固定寫法就 404，唔會砌出其他 key（path traversal）；content type 由 route 決定，唔靠 R2 metadata。
 * If-None-Match 啱就 304；HEAD 用 head()，唔下載成個檔（backlog B-051）。CORS、CSP 等 header 見 routes.ts
 * A-023：img、lyrics（immutable）先睇 edge cache（caches.default），冇先讀 R2，200 嘅 body 背景寫入 cache；見 edgeCache.ts
 */
import { plainLyricsJson, type LyricsJson } from '@r-gram/catalog';
import type { Context } from 'hono';
import type { AppEnv } from '../app';
import { assetError } from '../assets/errors';
import { formatOfImageName, imageKeyOf } from '../assets/imageName';
import {
    CATALOG_CACHE,
    CATALOG_JSON_KEY,
    HTTP_STATUS,
    IMMUTABLE_CACHE,
    JSON_CONTENT_TYPE,
} from '../config';
import { lyricsKey } from '../tracks/songText';
import { matchesIfNoneMatch } from './conditional';
import {
    contentHeadersOf,
    createEdgeCache,
    isEdgeCacheable,
    type ContentHeaders,
    type EdgeCache,
} from './edgeCache';
import { catalogError } from './errors';
import { parseLyricsName } from './lyricsName';

interface ServedObject {
    key: string;
    contentType: string;
    cacheControl: string;
    /** 冇呢個 object 嘅回應 */
    missing: (c: Context<AppEnv>) => Response;
    /** 預設用 R2 嘅 etag */
    etagOf?: (object: R2Object) => string;
    /** 預設原樣出 R2 嘅 body */
    transform?: (object: R2ObjectBody) => Promise<string>;
}

const PLAIN_ETAG_MARK = '-plain';

const hasBody = (object: R2Object): object is R2ObjectBody => 'body' in object;

const load = (c: Context<AppEnv>, key: string): Promise<R2Object | null> =>
    c.req.method === 'HEAD' ? c.env.CATALOG.head(key) : c.env.CATALOG.get(key);

/** A-023：immutable 檔先用 edge cache；冇 ExecutionContext（Hono 會 throw）就唔用 */
const edgeCacheFor = (c: Context<AppEnv>, cacheControl: string): EdgeCache | null => {
    if (!isEdgeCacheable(cacheControl)) return null;
    try {
        return createEdgeCache(c.req.url, c.executionCtx);
    } catch {
        return null;
    }
};

/** 304 / HEAD 唔出 body（未讀嘅 body 要 cancel）；其他照出。cache 命中同 R2 都行呢度，CORS 由 middleware 喺出口加 */
const respond = async (
    c: Context<AppEnv>,
    body: ReadableStream | null,
    headers: ContentHeaders,
): Promise<Response> => {
    if (matchesIfNoneMatch(c.req.header('if-none-match'), headers.etag)) {
        await body?.cancel();
        return c.body(null, HTTP_STATUS.notModified, { ...headers });
    }
    if (c.req.method === 'HEAD' || body === null) {
        await body?.cancel();
        return c.body(null, HTTP_STATUS.ok, { ...headers });
    }
    return c.body(body, HTTP_STATUS.ok, { ...headers });
};

const serveObject = async (c: Context<AppEnv>, served: ServedObject): Promise<Response> => {
    const edge = edgeCacheFor(c, served.cacheControl);
    const hit = await edge?.match();
    if (hit) return respond(c, hit.body, contentHeadersOf(hit));
    const object = await load(c, served.key);
    if (!object) return served.missing(c);
    const headers: ContentHeaders = {
        'content-type': served.contentType,
        'cache-control': served.cacheControl,
        etag: served.etagOf?.(object) ?? object.httpEtag,
    };
    // HEAD（head()）冇 body；304 唔使 transform。兩樣都冇完整 body，唔寫 cache
    const fullBody =
        hasBody(object) && !matchesIfNoneMatch(c.req.header('if-none-match'), headers.etag);
    if (!fullBody) return respond(c, hasBody(object) ? object.body : null, headers);
    const payload = served.transform ? await served.transform(object) : object.body;
    // 只有 200 先入 cache（錯誤喺上面 missing 已經返咗）
    return c.body(edge ? edge.store(payload, headers) : payload, HTTP_STATUS.ok, { ...headers });
};

/** ETag = 內容 hash（= catalog_state.hash）；冇記低就退返 R2 etag */
const catalogEtag = (object: R2Object): string => {
    const hash = object.customMetadata?.hash;
    return hash ? `"${hash}"` : object.httpEtag;
};

export const serveCatalog = (c: Context<AppEnv>): Promise<Response> =>
    serveObject(c, {
        key: CATALOG_JSON_KEY,
        contentType: JSON_CONTENT_TYPE,
        cacheControl: CATALOG_CACHE,
        missing: (context) => catalogError(context, 'notReady'),
        etagOf: catalogEtag,
    });

export const serveImage = async (c: Context<AppEnv>): Promise<Response> => {
    const name = c.req.param('name') ?? '';
    const format = formatOfImageName(name);
    const missing = (context: Context<AppEnv>) => assetError(context, 'notFound');
    if (!format) return missing(c);
    return serveObject(c, {
        key: imageKeyOf(name),
        contentType: format.contentType,
        cacheControl: IMMUTABLE_CACHE,
        missing,
    });
};

/** 純文字版：同一個 R2 檔，ETag 收尾加 `-plain`（同原檔分開 cache） */
const plainEtag = (object: R2Object): string =>
    object.httpEtag.replace(/"$/u, `${PLAIN_ETAG_MARK}"`);

const toPlain = async (object: R2ObjectBody): Promise<string> =>
    JSON.stringify(plainLyricsJson(await object.json<LyricsJson>()));

export const serveLyrics = async (c: Context<AppEnv>): Promise<Response> => {
    const parsed = parseLyricsName(c.req.param('name') ?? '');
    const missing = (context: Context<AppEnv>) => catalogError(context, 'notFound');
    if (!parsed) return missing(c);
    const plain = parsed.plain ? { etagOf: plainEtag, transform: toPlain } : {};
    return serveObject(c, {
        key: lyricsKey(parsed.stored),
        contentType: JSON_CONTENT_TYPE,
        cacheControl: IMMUTABLE_CACHE,
        missing,
        ...plain,
    });
};
