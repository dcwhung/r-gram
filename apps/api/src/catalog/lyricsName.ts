/*
 * 歌詞公開檔名（API-072；Functional Spec CR-021 D186）：`<16 hex>.json` = R2 嗰個檔；
 * `<16 hex>.plain.json` = 同一個檔去咗時間標記（現場歌），即時轉，R2 冇另存，所以唔使清
 */
import { LYRICS_HASH_HEX_CHARS, LYRICS_NAME_SUFFIX, LYRICS_PLAIN_SUFFIX } from '../config';

export interface LyricsName {
    /** R2 嗰個檔嘅名（`<16 hex>.json`） */
    stored: string;
    plain: boolean;
}

const HASH = new RegExp(`^[0-9a-f]{${LYRICS_HASH_HEX_CHARS}}$`);

const hashOf = (name: string, suffix: string): string | null => {
    if (!name.endsWith(suffix)) return null;
    const hash = name.slice(0, -suffix.length);
    return HASH.test(hash) ? hash : null;
};

/** 唔啱兩種寫法 → null（唔會砌出其他 key） */
export const parseLyricsName = (name: string): LyricsName | null => {
    const plainHash = hashOf(name, LYRICS_PLAIN_SUFFIX);
    if (plainHash !== null) return { stored: `${plainHash}${LYRICS_NAME_SUFFIX}`, plain: true };
    const hash = hashOf(name, LYRICS_NAME_SUFFIX);
    return hash === null ? null : { stored: name, plain: false };
};

/** D1 嘅 json_name → 純文字版嘅公開檔名 */
export const plainLyricsName = (storedName: string): string =>
    storedName.endsWith(LYRICS_NAME_SUFFIX)
        ? `${storedName.slice(0, -LYRICS_NAME_SUFFIX.length)}${LYRICS_PLAIN_SUFFIX}`
        : storedName;
