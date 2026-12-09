/*
 * Worker 錯誤回應 `{ error: { code, message, details } }` 嘅 code（Technical Spec「API 設計 → 通用錯誤」；用到先加）。
 * Worker（`apps/api/src/config.ts` re-export 做 ERROR_CODE）同管理端共用（audit A-005）：兩邊唔再各自寫字串
 */
export const API_ERROR_CODE = {
    unauthorized: 'UNAUTHORIZED',
    forbiddenOrigin: 'FORBIDDEN_ORIGIN',
    notFound: 'NOT_FOUND',
    validation: 'VALIDATION_ERROR',
    /** 版本前提唔成立：媒體 bucket 嘅檔喺讀入之後改過（T-106）、同步確認時資料改咗 */
    stale: 'STALE',
    /** 儲存會清走一首歌現有嘅歌詞：要帶 ?force=1 再叫（Functional Spec D30） */
    lyricsRemoved: 'LYRICS_REMOVED',
    /** body / 歌曲文字超出上限 */
    tooLarge: 'TOO_LARGE',
    /** 上載嘅圖唔係 WebP / JPEG / PNG（Content-Type 或者檔頭 magic bytes） */
    unsupportedType: 'UNSUPPORTED_TYPE',
    /** catalog.json 未生成過（API-070） */
    notReady: 'NOT_READY',
    /** 砌出嚟嘅 catalog document 過唔到 validator（API-061） */
    invalidDocument: 'INVALID_DOCUMENT',
    /** catalog.json 寫唔到 R2（API-061） */
    catalogWriteFailed: 'CATALOG_WRITE_FAILED',
    /** 同步：媒體 bucket 冇呢個資料夾，或者入面冇檔（API-034） */
    folderEmpty: 'FOLDER_EMPTY',
    /** 同步：單曲資料夾冇用得嘅 `info.txt`，唔同步（CR-022 D194；API-034） */
    infoRequired: 'INFO_REQUIRED',
    /** 同步：資料夾名唔啱 `<類別>-<NN>-<id>`，或者係 `_` 開頭嘅保留資料夾（API-034） */
    invalidFolder: 'INVALID_FOLDER',
    /** 同步：另一個資料夾都用緊呢個專輯 id（Functional Spec D67；API-034） */
    duplicateAlbumId: 'DUPLICATE_ALBUM_ID',
    /**
     * 寫返媒體 bucket：bucket 入面嘅 `info.txt`／歌曲文字檔大過上限（文字框冇顯示過內容），唔覆蓋（review S-181）；
     * 要喺電腦改細再上載
     */
    fileTooLarge: 'FILE_TOO_LARGE',
    /** 歌曲文字：歌號已經唔喺曲目表（`info.txt` 冇咗呢首，待確認移除），唔寫（T-106 API-041，review S-183） */
    trackNotListed: 'TRACK_NOT_LISTED',
    /** 寫返媒體 bucket：D1 記住嘅資料夾嘅 id 唔係呢張碟（人手改過 D1；T-106 API-019、041，review S-184） */
    folderMismatch: 'FOLDER_MISMATCH',
    /** 歌曲文字：呢首歌冇音檔（Functional Spec D54；T-106 API-041 用） */
    noAudio: 'NO_AUDIO',
    /** 歌曲文字：同一個歌號有幾個 `.txt`，而 D1 連住嗰個唔喺度（T-106 API-040、041） */
    textConflict: 'TEXT_CONFLICT',
    /** 封面結果：未有第一張封面就寫第二張（T-106 API-017；backlog B-067 ②） */
    noFirstCover: 'NO_FIRST_COVER',
    internal: 'INTERNAL',
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODE)[keyof typeof API_ERROR_CODE];
