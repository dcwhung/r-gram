/*
 * 單曲 `info.txt` 嘅曲目行（Functional Spec D191）：`年份 序號 歌名｜簡介`。年份 4 位、序號 1–2 位（同檔名一樣，
 * `singleCode.ts`），全形數字照收；簡介以第一個「｜」或者「|」拆，可有可冇，空 = 冇。行之前已經 trim
 */
import { codeOf } from '../scan/singleCode';
import { cleanTitle, toAsciiDigits } from './lines';

export interface SingleTrackLine {
    year: number;
    seq: number;
    title: string;
    note: string | null;
}

const DIGIT = '[0-9０-９]';
const SEPARATOR = '[\\s.．、､)）:：\\-–—_]';
const SINGLE_LINE = new RegExp(
    `^(${DIGIT}{4})${SEPARATOR}+(${DIGIT}{1,2})(?!${DIGIT})${SEPARATOR}*(.+)$`,
    'u',
);
const NOTE_BAR = /[｜|]/u;

const splitNote = (rest: string): { title: string; note: string | null } => {
    const bar = rest.search(NOTE_BAR);
    if (bar < 0) return { title: cleanTitle(rest), note: null };
    const note = cleanTitle(rest.slice(bar + 1));
    return { title: cleanTitle(rest.slice(0, bar)), note: note === '' ? null : note };
};

/** 唔啱格式、年份或者序號唔喺範圍、冇歌名 → null（長度由 parser 查） */
export const readSingleTrackLine = (line: string): SingleTrackLine | null => {
    const match = SINGLE_LINE.exec(line);
    if (!match) return null;
    const code = codeOf(
        Number(toAsciiDigits(match[1] ?? '')),
        Number(toAsciiDigits(match[2] ?? '')),
    );
    const { title, note } = splitNote(match[3] ?? '');
    return code && title !== '' ? { ...code, title, note } : null;
};
