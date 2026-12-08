/*
 * 歌名尾嘅標記（Functional Spec CR-021 D184；Technical Spec「CR-021 對技術設計的影響」）：
 * 「(Live)」= 現場歌；「(Bonus Track)」= 錄音室歌（就算喺現場專輯）。半形全形括號、大細楷、括號內外空格都得，
 * 只認最尾一個；「Alive」唔算（要連括號）；淨係標記、冇歌名唔算（S-678）。比較用 NFKC 之後嘅字，`base` 只用嚟比較，唔顯示
 */
import type { ReleaseCategory } from '../schema/releaseCategory';
import { titleKey } from '../sync/titleKey';

export type SongTag = 'live' | 'bonus';

export interface SongTagged {
    tag: SongTag | null;
    base: string;
}

/** NFKC 之後全形括號已經變半形 */
const TRAILING_TAG = /\s*\(\s*(live|bonus\s*track)\s*\)\s*$/iu;

export const songTagOf = (title: string): SongTagged => {
    const normalized = title.normalize('NFKC');
    const match = TRAILING_TAG.exec(normalized);
    const base = match ? normalized.slice(0, match.index).trim() : '';
    if (!match?.[1] || base === '') return { tag: null, base: normalized.trim() };
    const tag: SongTag = match[1].toLowerCase() === 'live' ? 'live' : 'bonus';
    return { tag, base };
};

/** 現場歌：「(Live)」→ 係；「(Bonus Track)」→ 唔係；否則睇專輯類別 */
export const isLiveSong = (category: ReleaseCategory, title: string): boolean => {
    const { tag } = songTagOf(title);
    if (tag !== null) return tag === 'live';
    return category === 'live';
};

/** 配對單一來源用嘅 key：拎走標記再 titleKey() */
export const sourceKey = (title: string): string => titleKey(songTagOf(title).base);
