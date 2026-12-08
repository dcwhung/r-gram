/*
 * 由資料砌返 `info.txt`（Technical Spec API-018：資料夾未有 `info.txt` 時文字框嘅範本）。
 * 同用戶自己個檔一樣嘅樣：全形冒號、`1. 歌名`（唔補零）、按歌號排；冇年份唔出嗰行；LF、檔尾一個換行。
 * CR-022：`single` = `年份 序號 歌名｜簡介`（序號補零到兩位，冇簡介唔出「｜」）；冇年份序號嘅歌照用 `1. 歌名`。
 * `parseAlbumInfo(formatAlbumInfo(x, f), f)` 讀返 `x`（歌名已 trim、冇換行）
 */
import { singleLabelOf } from '../scan/singleCode';
import { INFO_COLON, INFO_LABEL_OF } from './lines';
import type { AlbumInfoFields, AlbumInfoTrack, InfoFormat } from './types';

const TRACK_SEPARATOR = '. ';
const NOTE_SEPARATOR = '｜';

const labelLine = (field: keyof typeof INFO_LABEL_OF, value: string): string =>
    `${INFO_LABEL_OF[field]}${INFO_COLON}${value}`;

const numberedLine = ({ no, title }: AlbumInfoTrack): string => `${no}${TRACK_SEPARATOR}${title}`;

const singleLine = (track: AlbumInfoTrack): string => {
    const { year, seq, title, note } = track;
    if (year == null || seq == null) return numberedLine(track);
    const head = `${singleLabelOf({ year, seq })} ${title}`;
    return note ? `${head}${NOTE_SEPARATOR}${note}` : head;
};

export const formatAlbumInfo = (
    { title, year, tracks }: AlbumInfoFields,
    format: InfoFormat = 'numbered',
): string => {
    const head = [labelLine('title', title)];
    if (year !== null) head.push(labelLine('year', String(year)));
    const lineOf = format === 'single' ? singleLine : numberedLine;
    const trackLines = [...tracks].sort((a, b) => a.no - b.no).map(lineOf);
    return [...head, labelLine('tracks', ''), ...trackLines, ''].join('\n');
};
