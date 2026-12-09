/*
 * @r-gram/catalog public API：內容資料嘅純邏輯（catalog 型別同驗證、LRC、歌曲文字、`info.txt`、資料夾名、檢查結果、掃描配對、字母盤標記、顏色、參考資料轉 catalog）。
 * 唔掂 DOM、唔用 Vite / Worker API；播放端、管理端、Backend 共用，保證「管理端驗得過 = 播放端讀得到」。
 */
export { formatAlbumInfo } from './album-info/formatAlbumInfo';
// 管理端 ↔ Worker 嘅契約（audit A-005）：Worker route 用 `satisfies`，管理端直接 import
export type {
    ApiAlbum,
    CoverRequestBody,
    CoverResponse,
    SiteStats,
    UploadedImage,
} from './api-contract/albums';
export type { CheckItem } from './api-contract/checkItem';
export { API_ERROR_CODE, type ApiErrorCode } from './api-contract/errorCodes';
export type { SourceItem, SourceLink, SourcesReport } from './api-contract/sources';
export type {
    FailedTrack,
    FolderSyncResult,
    MissingAlbum,
    SyncedAlbum,
    SyncedTrack,
    SyncFolderItem,
    SyncFolderStatus,
    SyncOverview,
} from './api-contract/sync';
export { INFO_TEXT_MAX_BYTES, INFO_TEXT_MAX_LINES, NOTE_MAX_CHARS } from './album-info/limits';
export { infoTooLarge, parseAlbumInfo } from './album-info/parseAlbumInfo';
export type { AlbumInfo, AlbumInfoFields, AlbumInfoTrack, InfoFormat } from './album-info/types';
export { dominantColor, glowColor, NEUTRAL_ACCENT, NEUTRAL_GLOW } from './color/color';
export { isHexColour } from './color/hexColour';
export { parseLyricsJson } from './lrc/lyricsJson';
export {
    parseLrc,
    toLyricsJson,
    type LrcError,
    type LrcErrorCode,
    type LrcResult,
    type LyricLine,
    type LyricsJson,
    type PlainLyricLine,
} from './lrc/parseLrc';
export {
    classifyFile,
    fileNameOf,
    INFO_FILE_NAME,
    type NumberOf,
    trackNoOf,
    type CoverKind,
    type FileClass,
    type NumberedKind,
    type UnmatchedReason,
} from './scan/classifyFile';
export type { ScanFile } from './scan/scanFiles';
export {
    singleCodeOf,
    singleKeyOf,
    singleLabelOf,
    singleNumberOf,
    titleFromSingleFileName,
    type SingleCode,
} from './scan/singleCode';
export { titleFromFileName } from './scan/titleFromFileName';
export {
    FAVOURITES_ALBUM_ID,
    isAlbumId,
    isTrackId,
    isTrackNo,
    TRACK_NO_MAX,
    TRACK_NO_MIN,
    trackIdFor,
} from './schema/ids';
export { COLLOQUIAL, messageEntries } from './i18n/colloquial';
export {
    createTranslator,
    type LeafKeys,
    type ParamArgs,
    type Translator,
} from './i18n/createTranslator';
export { fillMessage, type MessageParams } from './i18n/fillMessage';
export { InvalidImageError, type ImageSize } from './image-size/invalidImage';
export { parseJpeg } from './image-size/jpeg';
export { parsePng, PNG_SIGNATURE } from './image-size/png';
export { COVER_SIDE_PX, IMAGE_MAX_BYTES, IMAGE_MAX_MB, THUMB_SIDE_PX } from './schema/coverSize';
export type { CatalogError, CatalogErrorCode } from './schema/issues';
export { mediaUrl } from './schema/mediaUrl';
export {
    albumOrder,
    expectedFolder,
    isReleaseCategory,
    parseAlbumFolder,
    RELEASE_CATEGORIES,
    type AlbumFolder,
    type ReleaseCategory,
} from './schema/releaseCategory';
export { parseCatalogDocument, type CatalogParseResult } from './schema/parseCatalogDocument';
export { isRecord } from './schema/isRecord';
export { isAlbumYear, YEAR_MAX, YEAR_MIN } from './schema/year';
export {
    CATALOG_VERSION,
    CREDIT_FIELDS,
    type CatalogAlbum,
    type CatalogDocument,
    type CatalogTrack,
    type CreditField,
    type TrackCredits,
} from './schema/types';
export { matchCredits, type CreditMatchResult, type MatchedCredits } from './seed/matchCredits';
export { seedToCatalog, type SeedCatalogOptions } from './seed/seedToCatalog';
export type {
    SeedAlbum,
    SeedCreditAlbum,
    SeedCreditTrack,
    SeedCredits,
    SeedDiscography,
    SeedTrack,
} from './seed/types';
export { plainLyricsJson } from './shared-source/plainLyrics';
export { resolveSources } from './shared-source/resolveSources';
export { isLiveSong, songTagOf, sourceKey, type SongTag } from './shared-source/songTag';
export type {
    LinkedSource,
    SourceAlbum,
    SourceRef,
    SourceReport,
    SourceResolution,
    SourceTrack,
    TrackSources,
} from './shared-source/types';
export { formatSongText } from './song-text/formatSongText';
export {
    CREDIT_MAX_CHARS,
    LYRIC_LINE_MAX_CHARS,
    SONG_TEXT_MAX_BYTES,
    SONG_TEXT_MAX_LINES,
    TITLE_MAX_CHARS,
} from './song-text/limits';
export { parseSongText, songOf } from './song-text/parseSongText';
export { SONG_TEXT_RULES_VERSION, songTextSourceTag } from './song-text/rulesVersion';
export type {
    SongLyrics,
    SongText,
    SongTextError,
    SongTextErrorCode,
    SongTextFields,
    SongTextHint,
    SongTextHintCode,
    SongTextResult,
} from './song-text/types';
export {
    CHECK_LEVELS,
    checkOf,
    CHECKS_MAX,
    type Check,
    type CheckCode,
    type CheckLevel,
} from './sync/checks';
export { isCheck } from './sync/isCheck';
export { planFolderSync } from './sync/planFolderSync';
export {
    SONG_TEXT_NAME_MAX_CHARS,
    songTextFileName,
    songTextTarget,
    type SongTextTarget,
    type SongTextTargetInput,
} from './sync/songTextTarget';
export {
    carriedChecks,
    sortChecks,
    textChecks,
    type TextCheckInput,
    type TextReadSummary,
} from './sync/textChecks';
export { titleKey } from './sync/titleKey';
export type {
    CoverJob,
    FolderPlan,
    PendingRemoval,
    PlannedTrack,
    RenumberPlan,
    RemovalKind,
    SyncAlbumState,
    SyncInfo,
    SyncInput,
    SyncTrackState,
    TrackMove,
    TextSource as SyncTextSource,
} from './sync/types';
export { WHEEL_KEY_FALLBACK, wheelKeyFor } from './wheel/wheelKeyFor';
