/*
 * 單曲資料夾（類別 `single`）嘅檔名開頭「年份 序號」（Functional Spec D190；Technical Spec「CR-022 對技術設計的影響」）：
 * 年份 4 位（`isAlbumYear`），序號 1–2 位（1–99，後面唔可以再係數字），中間一定要有分隔；序號同歌名之間嘅分隔可有可冇
 *（`2014 01心照一生.mp4`）。以「年份 + 序號」配對 `info.txt` 嘅曲目行（D193）
 */
import { isAlbumYear } from '../schema/year';
import { TITLE_MAX_CHARS } from '../song-text/limits';
import { fileNameOf } from './classifyFile';

export interface SingleCode {
    year: number;
    seq: number;
}

export const SINGLE_SEQ_MIN = 1;
export const SINGLE_SEQ_MAX = 99;
const SEQ_DIGITS = 2;

/** 分隔同 `titleFromFileName` 一樣：空格、`.`、`-`、`–`、`—`、`_` */
const LEADING_CODE = /^(\d{4})[\s._\-–—]+(\d{1,2})(?!\d)[\s._\-–—]*/u;

export const isSingleSeq = (seq: number): boolean =>
    Number.isInteger(seq) && seq >= SINGLE_SEQ_MIN && seq <= SINGLE_SEQ_MAX;

/** 年份同序號都喺範圍先算 */
export const codeOf = (year: number, seq: number): SingleCode | undefined =>
    isAlbumYear(year) && isSingleSeq(seq) ? { year, seq } : undefined;

/** 檔名（唔計資料夾）開頭嘅年份同序號；冇或者唔喺範圍 → undefined */
export const singleCodeOf = (key: string): SingleCode | undefined => {
    const match = LEADING_CODE.exec(fileNameOf(key));
    return match ? codeOf(Number(match[1]), Number(match[2])) : undefined;
};

/** 比較用：`1`、`01` 一樣 */
export const singleKeyOf = ({ year, seq }: SingleCode): string => `${year}-${seq}`;

/** 一首單曲嘅檔：同一個「年份 + 序號」= 佢嘅歌號 `no`，其他 = 冇歌號（groupFiles、classifyFile 嘅 numberOf） */
export const singleNumberOf =
    (code: SingleCode, no: number) =>
    (name: string): number | undefined => {
        const found = singleCodeOf(name);
        return found && singleKeyOf(found) === singleKeyOf(code) ? no : undefined;
    };

/** 顯示用（檢查結果）：`2009 01` */
export const singleLabelOf = ({ year, seq }: SingleCode): string =>
    `${year} ${String(seq).padStart(SEQ_DIGITS, '0')}`;

const withoutExtension = (name: string): string => {
    const dot = name.lastIndexOf('.');
    return dot <= 0 ? name : name.slice(0, dot);
};

/** 去走年份、序號同分隔嘅歌名（NFC、上限同 `titleFromFileName`）；剩低係空 = 成個檔名 */
export const titleFromSingleFileName = (key: string): string => {
    const base = withoutExtension(fileNameOf(key)).normalize('NFC');
    const rest = base.replace(LEADING_CODE, '').trim();
    const title = rest === '' ? base.trim() : rest;
    return [...title].slice(0, TITLE_MAX_CHARS).join('');
};
