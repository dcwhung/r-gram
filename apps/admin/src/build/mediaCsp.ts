/*
 * Build 時用（vite.config.ts 嘅 plugin），唔入 app bundle：同步頁 CSP 嘅 connect-src 由 `https:`（任何 https host）
 * 收窄到媒體 bucket 嘅 origin（backlog B-092 ⑤，review S-233）。同步頁唯一唔同源嘅請求係攞封面來源
 *（`mediaBase` + key，mediaBase = Worker 嘅 MEDIA_BASE），所以用 apps/api/wrangler.toml 嘅 MEDIA_BASE。
 * 搵唔到或者唔啱就 throw：build 失敗好過出一個擋晒封面嘅 CSP
 */

/** `MEDIA_BASE = "…"`（行頭，註解行唔計） */
const MEDIA_BASE_LINE = /^\s*MEDIA_BASE\s*=\s*"([^"]*)"\s*$/m;
const ANY_HTTPS_CONNECT = /(connect-src 'self') https:(;|$)/m;

/** wrangler.toml → 媒體 bucket 嘅 https origin（冇 / 結尾） */
export const mediaOriginOf = (toml: string): string => {
    const value = MEDIA_BASE_LINE.exec(toml)?.[1];
    let url: URL | undefined;
    try {
        url = new URL(value ?? '');
    } catch {
        url = undefined;
    }
    if (!url || url.protocol !== 'https:')
        throw new Error('apps/api/wrangler.toml: MEDIA_BASE must be an https URL');
    return url.origin;
};

/** `_headers` 嘅 `connect-src 'self' https:` → `connect-src 'self' <origin>`；其他唔郁 */
export const withMediaConnectSrc = (headers: string, origin: string): string => {
    if (!ANY_HTTPS_CONNECT.test(headers))
        throw new Error("_headers: expected connect-src 'self' https: to narrow");
    return headers.replace(ANY_HTTPS_CONNECT, `$1 ${origin}$2`);
};
