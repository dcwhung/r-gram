/*
 * 單曲 `info.txt` 嘅曲目行點樣入曲目表（Functional Spec D191、D192）：歌號 = 收錄次序（1 起，唔按年份排）；
 * 同一個「年份 + 序號」用第一個（INFO_DUPLICATE_CODE）；歌名或者簡介太長 = INFO_TOO_LONG；唔啱格式 = INFO_UNKNOWN_LINE
 */
import { singleKeyOf, singleLabelOf } from '../scan/singleCode';
import { charCount, TITLE_MAX_CHARS } from '../song-text/limits';
import { checkOf, type Check } from '../sync/checks';
import { NOTE_MAX_CHARS } from './limits';
import { readSingleTrackLine, type SingleTrackLine } from './singleLines';
import type { AlbumInfo } from './types';

export interface SingleState {
    /** 已收錄嘅「年份 + 序號」 */
    codes: Set<string>;
    tracks: Map<number, AlbumInfo['tracks'][number]>;
    checks: Check[];
}

const tooLong = ({ title, note }: SingleTrackLine): number | null => {
    if (charCount(title) > TITLE_MAX_CHARS) return TITLE_MAX_CHARS;
    return note !== null && charCount(note) > NOTE_MAX_CHARS ? NOTE_MAX_CHARS : null;
};

export const applySingleLine = (text: string, line: number, state: SingleState): void => {
    const read = readSingleTrackLine(text);
    if (!read) return void state.checks.push(checkOf('INFO_UNKNOWN_LINE', { line }));
    const key = singleKeyOf(read);
    if (state.codes.has(key))
        return void state.checks.push(
            checkOf('INFO_DUPLICATE_CODE', { line }, { code: singleLabelOf(read) }),
        );
    const max = tooLong(read);
    if (max !== null) return void state.checks.push(checkOf('INFO_TOO_LONG', { line }, { max }));
    state.codes.add(key);
    const no = state.tracks.size + 1;
    state.tracks.set(no, {
        no,
        year: read.year,
        seq: read.seq,
        title: read.title,
        note: read.note,
        line,
    });
};
