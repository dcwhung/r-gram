/* apps/api 嘅 named constants：cookie、TTL、HTTP status、錯誤碼、回應 header、env 規則 */

export const SECOND_MS = 1000;
const MINUTE_SECONDS = 60;
const DAY_SECONDS = 24 * 60 * MINUTE_SECONDS;
const SESSION_DAYS = 30;

/** admin session：cookie 名一定要 __Host-（Secure、Path=/、冇 Domain） */
export const SESSION_COOKIE = '__Host-session';
export const SESSION_TTL_SECONDS = SESSION_DAYS * DAY_SECONDS;
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * SECOND_MS;
/** session token 隨機 bytes（D1 只存 SHA-256） */
export const SESSION_TOKEN_BYTES = 32;

const OAUTH_STATE_MINUTES = 10;
/** OAuth 開始 → callback 之間嘅 state + PKCE verifier（HMAC 簽名、短命） */
export const OAUTH_COOKIE = '__Host-oauth';
export const OAUTH_STATE_TTL_SECONDS = OAUTH_STATE_MINUTES * MINUTE_SECONDS;
export const OAUTH_STATE_BYTES = 16;
/** RFC 7636：verifier 43–128 字；32 bytes base64url = 43 字 */
export const PKCE_VERIFIER_BYTES = 32;

export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_ISSUERS: readonly string[] = [
    'https://accounts.google.com',
    'accounts.google.com',
];
export const GOOGLE_SCOPE = 'openid email';
export const OAUTH_CALLBACK_PATH = '/auth/google/callback';

/** SESSION_SECRET（HMAC-SHA-256 key）最少字數：`openssl rand -base64 32` 出 44 個字 */
export const SESSION_SECRET_MIN_LENGTH = 32;

export const HTTP_STATUS = {
    ok: 200,
    created: 201,
    noContent: 204,
    found: 302,
    notModified: 304,
    badRequest: 400,
    unauthorized: 401,
    forbidden: 403,
    notFound: 404,
    conflict: 409,
    payloadTooLarge: 413,
    unsupportedMediaType: 415,
    unprocessable: 422,
    internalError: 500,
    badGateway: 502,
} as const;

/** 錯誤回應嘅 code：同管理端共用，定義喺 @r-gram/catalog 嘅 api-contract（audit A-005）*/
export { API_ERROR_CODE as ERROR_CODE, type ApiErrorCode as ErrorCode } from '@r-gram/catalog';

/** 刪除（ID 守衛）同清走歌詞嘅確認：只有 `?force=1` 先當確認咗 */
export const FORCE_CONFIRMED = '1';

/** rb-discography-catalog 入面歌詞 JSON 嘅 prefix（Technical Spec「R2 key layout」） */
export const LYRICS_KEY_PREFIX = 'catalog/v1/lyrics/';
/** 歌詞檔名：內容 sha256 嘅頭 16 個 hex + `.json`（同封面圖一樣用 hash 檔名） */
export const LYRICS_HASH_HEX_CHARS = 16;
/** 歌詞檔名嘅尾 */
export const LYRICS_NAME_SUFFIX = '.json';
/** CR-021（D186）：公開網址用呢個尾 = 同一個檔去咗時間標記（現場歌）；R2 冇另存 */
export const LYRICS_PLAIN_SUFFIX = '.plain.json';
export const JSON_CONTENT_TYPE = 'application/json';

/** rb-discography-catalog 入面封面圖嘅 prefix（Technical Spec「R2 key layout」）；公開網址 /catalog/v1/img/<name> */
export const IMAGE_KEY_PREFIX = 'catalog/v1/img/';
/** 圖檔名：內容 sha256 嘅頭 16 個 hex + 副檔名（Technical Spec「assets」） */
export const IMAGE_HASH_HEX_CHARS = 16;
/** 上載圖大細上限、封面兩個尺寸：管理端同 Worker 共用（packages/catalog，T-116） */
export { COVER_SIDE_PX, IMAGE_MAX_BYTES, IMAGE_MAX_MB, THUMB_SIDE_PX } from '@r-gram/catalog';
/**
 * API-017 讀圖嘅頭幾多 bytes（R2 range get，review S-186）：PNG 嘅 IHDR 喺頭 33 bytes、WebP 第一個 chunk 喺頭 30 bytes，
 * 一定夠；JPEG 嘅 SOF 喺 APPn（EXIF、ICC 每段最多 64 KB，可以幾段）之後，固定長度保證唔到：頭唔夠而個檔更長就再讀成個檔，
 * 上限係 IMAGE_MAX_BYTES（assets 嘅圖全部經 API-050 上載）。管理端 canvas 出嘅 JPEG 冇大 metadata，一次就夠
 */
export const IMAGE_HEADER_BYTES = 64 * 1024;
/** API-017 body 字元上限（未 parse 就擋）：sourceKey 最長 1024，其餘欄好短 */
export const COVER_BODY_MAX_CHARS = 8 * 1024;
const YEAR_SECONDS = 365 * DAY_SECONDS;
/** hash 檔名 = 內容不變：永久 cache（Technical Spec「核心原則 2」） */
export const IMMUTABLE_CACHE = `public, max-age=${YEAR_SECONDS}, immutable`;

/** 而家生效嘅 catalog.json（Technical Spec「R2 key layout」） */
export const CATALOG_JSON_KEY = 'catalog/v1/catalog.json';
/** 公開路由（API-070–072）；圖同歌詞嘅網址前綴寫入 catalog.json 嘅 imageBase / lyricsBase */
export const CATALOG_PUBLIC_PATH = '/catalog/v1';
export const IMAGE_PUBLIC_PATH = `${CATALOG_PUBLIC_PATH}/img/`;
export const LYRICS_PUBLIC_PATH = `${CATALOG_PUBLIC_PATH}/lyrics/`;
/** catalog.json：播放端返回前景時重新驗證，「儲存即生效」最遲約 60 秒（Technical Spec「性能考量」） */
export const CATALOG_MAX_AGE_SECONDS = MINUTE_SECONDS;
export const CATALOG_CACHE = `public, max-age=${CATALOG_MAX_AGE_SECONDS}`;
/**
 * 生成 catalog 時，寫 R2 之前另一個請求已經寫咗新嘅一份（條件寫入唔成功）：由讀 D1 重新嚟過嘅次數上限
 *（單一管理員，撞三次已經極少；用完就當寫入失敗，管理端出重試）
 */
export const CATALOG_WRITE_ATTEMPTS = 3;
/** /catalog/v1/*：唔准行 script、唔准載入任何嘢（圖同管理端同一個 origin，backlog B-051） */
export const PUBLIC_CONTENT_POLICY = "default-src 'none'; sandbox";
/** 播放端（另一個 origin）要讀到 ETag（backlog B-035） */
export const ETAG_HEADER = 'ETag';

/** Worker 所有回應：唔畀搜尋引擎收錄 */
export const ROBOTS_HEADER_VALUE = 'noindex';
/** /api、/auth：唔准被其他網站 frame（clickjacking）、唔准 cache */
export const FRAME_OPTIONS_VALUE = 'DENY';
export const FRAME_ANCESTORS_POLICY = "frame-ancestors 'none'";
export const NO_STORE = 'no-store';
/** callback 網址有 OAuth code + state：由 /auth 嘅頁出去唔帶 Referer */
export const NO_REFERRER = 'no-referrer';
export const NO_SNIFF = 'nosniff';

/**
 * 同步（T-105；Technical Spec「CR-007 → 同步嘅設計 → 每個請求嘅操作上限」、R-016）：Worker 每個請求對 Cloudflare 服務
 *（R2、D1 binding）嘅操作有上限（假設 1000 個；部署前對官方文件，backlog B-074 ④）。
 * 一次 API-034 最多處理呢個數嘅「有嘢做」嘅歌（要寫 D1 或者要讀 `.txt`）。操作數（review S-169）：
 * list 第一層 ≤ SCAN_LIST_PAGES_MAX + findAlbum ≤ 1 + list 資料夾 ≤ SCAN_LIST_PAGES_MAX + D1 狀態 1 + `info.txt` 1 +
 * 專輯 1 + 每首（讀 `.txt` 1 + 歌詞 JSON put 1 + D1 1）× 100 + finishAlbum 1 + 生成 catalog 約 5 + 清歌詞 2 ≈ 320；
 * 極端情況（每首 id 撞晒、insertNumbered 試 4 次又 STALE 要即刻清檔）約 830，都喺假設嘅 1000 之內。
 * 原聲大碟 41 首一次過做得晒；超過就分批（回 more / nextFrom）。取代 Technical Spec 寫嘅 SCAN_TEXT_READS_MAX（只計讀檔）。
 * 寫返媒體 bucket（T-106，review S-188）：API-019 `info.txt` = findAlbum 1 + 第一層 list ≤ SCAN_LIST_PAGES_MAX +
 * findAlbum ≤ 1 + 資料夾 list ≤ SCAN_LIST_PAGES_MAX + put 1 + 上面嘅同步（約 320，極端約 830）≈ 335，極端約 845；
 * API-041 歌曲文字一樣，另加讀 `info.txt` 1（曲目表，S-183）+ trackOf 1 ≈ 337，極端約 847：100 首嘅碟都喺 1000 之內，
 * 但只剩約 15% 空位。API-017 封面結果 = findAlbum 1 + assets 1 + 讀圖頭 2（JPEG 頭唔夠再讀 1–2，S-186）+ head 1 +
 * UPDATE 1（寫唔到再讀 1，S-187）+ 生成 catalog 約 5 ≈ 11，極端約 14
 */
export const SYNC_TRACKS_MAX = 100;
/**
 * 媒體 bucket 一次 list 最多讀幾頁（每頁最多 1000 個，一頁 = 一個 R2 操作；review S-136）：
 * 一張碟嘅資料夾幾十個檔、bucket 第一層幾十個資料夾，一頁就夠；到咗上限就停，回應講明（truncated），唔會一直讀落去
 */
export const SCAN_LIST_PAGES_MAX = 5;
/**
 * 一次 API-035 最多確認幾多項（Technical Spec SYNC_REMOVALS_MAX）。操作數（review S-169）：每項 track 約 8
 *（D1 讀 1 + list 資料夾 ≤ SCAN_LIST_PAGES_MAX，同一張碟只 list 一次 + `info.txt` 1 + D1 寫 1），50 項 + 第一層 list +
 * 生成 catalog 約 405；50 張大碟（每張 999 首有歌詞）時清歌詞每 100 個名一句 D1，加埋約 710，都喺假設嘅 1000 之內
 */
export const SYNC_REMOVALS_MAX = 50;
/**
 * API-035 body 每項最多幾多字元（未 parse 就擋，backlog B-082 ②）：key（R2 最長 1024 byte）、資料夾、
 * 顯示用嘅歌名（TITLE_MAX_CHARS）加 id，就算每個字都寫成 `\uXXXX` 都夠
 */
const SYNC_REMOVAL_ITEM_MAX_CHARS = 16 * 1024;
const SYNC_REMOVALS_ENVELOPE_CHARS = 1024;
export const SYNC_REMOVALS_BODY_MAX_CHARS =
    SYNC_REMOVALS_MAX * SYNC_REMOVAL_ITEM_MAX_CHARS + SYNC_REMOVALS_ENVELOPE_CHARS;
