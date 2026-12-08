import { isAlbumId, isTrackId } from './ids';
import { isReleaseCategory } from './releaseCategory';
import { isAlbumYear } from './year';
import { type CatalogError, type Fields, Issues, isRecord } from './issues';
import { CATALOG_VERSION, CREDIT_FIELDS, type CatalogDocument } from './types';

export type CatalogParseResult =
    { ok: true; document: CatalogDocument } | { ok: false; errors: CatalogError[] };

const ACCENT = /^#[0-9a-f]{6}$/i;
/** 完整嘅 ISO 8601 時刻（有時間同時區），例如 `2026-11-24T16:50:00.000Z` */
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;
/** `https://host/` 或者 `https://host/path/`：之後會直接駁 R2 key，所以唔可以有 query、fragment、userinfo、空格 */
const HTTPS_BASE = /^https:\/\/[^\s/?#@]+\/(?:[^\s?#]*\/)?$/;
const WHEEL_KEY_MAX_CHARS = 2;
const BASE_FIELDS = ['mediaBase', 'imageBase', 'lyricsBase'] as const;

const isPositiveInteger = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value > 0;

const isIsoInstant = (value: unknown): boolean =>
    typeof value === 'string' && ISO_INSTANT.test(value) && !Number.isNaN(Date.parse(value));

/** 1–2 個字，頭尾冇空白 */
const isWheelKey = (value: unknown): boolean =>
    typeof value === 'string' &&
    value !== '' &&
    value.trim() === value &&
    charCount(value) <= WHEEL_KEY_MAX_CHARS;

/** 按字（code point）計，中文字同 emoji 都當一個字 */
const charCount = (value: string) => Array.from(value).length;

/** 成份文件入面唔可以重覆嘅值 */
interface Seen {
    albumIds: Set<string>;
    trackIds: Set<string>;
}

/** 記低一個值；之前見過就報 DUPLICATE */
const claim = (issues: Issues, seen: Set<unknown>, value: unknown, path: string): void => {
    issues.check(!seen.has(value), path, 'DUPLICATE');
    seen.add(value);
};

const checkCredits = (issues: Issues, value: unknown, path: string): void => {
    if (value === null) return;
    if (!issues.check(isRecord(value), path, 'NOT_AN_OBJECT')) return;
    const credits = value as Fields;
    CREDIT_FIELDS.forEach((field) =>
        issues.text(credits[field], `${path}.${field}`, { nullable: true }),
    );
};

/** CR-022（D195）：可選；有就要啱（年份範圍、非空文字） */
const checkSingleFields = (issues: Issues, track: Fields, path: string): void => {
    if ('year' in track) {
        const valid = track.year === null || isAlbumYear(track.year);
        issues.check(valid, `${path}.year`, 'INVALID_NUMBER');
    }
    if ('note' in track) issues.text(track.note, `${path}.note`, { nullable: true });
};

const checkTrack = (
    issues: Issues,
    value: unknown,
    path: string,
    seen: Seen,
    numbers: Set<unknown>,
): void => {
    if (!issues.check(isRecord(value), path, 'NOT_AN_OBJECT')) return;
    const track = value as Fields;
    const validId = typeof track.id === 'string' && isTrackId(track.id);
    if (issues.check(validId, `${path}.id`, 'INVALID_ID')) {
        claim(issues, seen.trackIds, track.id, `${path}.id`);
    }
    if (issues.check(isPositiveInteger(track.no), `${path}.no`, 'INVALID_NUMBER')) {
        claim(issues, numbers, track.no, `${path}.no`);
    }
    issues.text(track.title, `${path}.title`);
    checkCredits(issues, track.credits, `${path}.credits`);
    (['audio', 'mv', 'lyrics'] as const).forEach((field) =>
        issues.text(track[field], `${path}.${field}`, { nullable: true }),
    );
    checkSingleFields(issues, track, path);
};

/** 類別同序號：兩個都必填（API-072） */
const checkCategory = (issues: Issues, album: Fields, path: string): void => {
    issues.check(isReleaseCategory(album.category), `${path}.category`, 'INVALID_CATEGORY');
    issues.check(isPositiveInteger(album.categoryNo), `${path}.categoryNo`, 'INVALID_NUMBER');
};

const isPresent = (value: unknown): boolean => value !== undefined && value !== null;

/**
 * CR-005（D55）：第二張封面（可選）。兩個欄各自係字串或者冇（undefined / null）；
 * 有一個冇另一個 → 冇嗰個報 UNPAIRED_COVER2；有第二張而冇第一張 → COVER2_WITHOUT_COVER
 */
const checkSecondCover = (issues: Issues, album: Fields, path: string): void => {
    const names = { cover2: album.cover2 ?? null, thumb2: album.thumb2 ?? null };
    issues.text(names.cover2, `${path}.cover2`, { nullable: true });
    issues.text(names.thumb2, `${path}.thumb2`, { nullable: true });
    const [hasCover2, hasThumb2] = [isPresent(names.cover2), isPresent(names.thumb2)];
    if (hasCover2 !== hasThumb2) {
        const missing = hasCover2 ? 'thumb2' : 'cover2';
        issues.check(false, `${path}.${missing}`, 'UNPAIRED_COVER2');
    }
    if (hasCover2) issues.check(isPresent(album.cover), `${path}.cover2`, 'COVER2_WITHOUT_COVER');
};

/** CR-007：舊 document 嘅 `label`、`subtitle` 唔再睇（播放端本機嘅舊副本照樣有效） */
const checkAlbumFields = (issues: Issues, album: Fields, path: string): void => {
    issues.text(album.title, `${path}.title`);
    issues.check(isWheelKey(album.wheelKey), `${path}.wheelKey`, 'INVALID_WHEEL_KEY');
    // CR-006（D63）：只有年份；舊 document 嘅 releaseDate、type 唔再睇
    issues.check(album.year === null || isAlbumYear(album.year), `${path}.year`, 'INVALID_NUMBER');
    checkCategory(issues, album, path);
    const validAccent = typeof album.accent === 'string' && ACCENT.test(album.accent);
    issues.check(validAccent, `${path}.accent`, 'INVALID_COLOUR');
    issues.text(album.cover, `${path}.cover`, { nullable: true });
    issues.text(album.thumb, `${path}.thumb`, { nullable: true });
    checkSecondCover(issues, album, path);
};

const checkAlbum = (issues: Issues, value: unknown, path: string, seen: Seen): void => {
    if (!issues.check(isRecord(value), path, 'NOT_AN_OBJECT')) return;
    const album = value as Fields;
    const validId = typeof album.id === 'string' && isAlbumId(album.id);
    if (issues.check(validId, `${path}.id`, 'INVALID_ID')) {
        claim(issues, seen.albumIds, album.id, `${path}.id`);
    }
    checkAlbumFields(issues, album, path);
    if (!issues.check(Array.isArray(album.tracks), `${path}.tracks`, 'NOT_AN_ARRAY')) return;
    const numbers = new Set<unknown>();
    (album.tracks as unknown[]).forEach((track, index) =>
        checkTrack(issues, track, `${path}.tracks[${index}]`, seen, numbers),
    );
};

const checkHeader = (issues: Issues, document: Fields): void => {
    issues.check(document.version === CATALOG_VERSION, 'version', 'UNSUPPORTED_VERSION');
    issues.check(isIsoInstant(document.generatedAt), 'generatedAt', 'INVALID_DATE');
    BASE_FIELDS.forEach((field) => {
        const base = document[field];
        issues.check(typeof base === 'string' && HTTPS_BASE.test(base), field, 'INVALID_URL');
    });
};

/**
 * 驗證 catalog 文件。Backend 發佈前驗一次，播放端載入時再驗一次（唔信任 cache 同網絡）。
 * 唔拋 exception：錯誤連 path 一次過列晒。通過就原樣回傳（已收窄型別）。
 */
export const parseCatalogDocument = (input: unknown): CatalogParseResult => {
    const issues = new Issues();
    if (!issues.check(isRecord(input), '$', 'NOT_AN_OBJECT'))
        return { ok: false, errors: issues.errors };
    const document = input as Fields;
    checkHeader(issues, document);
    if (issues.check(Array.isArray(document.albums), 'albums', 'NOT_AN_ARRAY')) {
        const seen: Seen = { albumIds: new Set(), trackIds: new Set() };
        (document.albums as unknown[]).forEach((album, index) =>
            checkAlbum(issues, album, `albums[${index}]`, seen),
        );
    }
    if (issues.errors.length > 0) return { ok: false, errors: issues.errors };
    return { ok: true, document: input as CatalogDocument };
};
