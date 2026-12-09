/*
 * 單曲簡介（Functional Spec D201；設計稿第 26 版補一 fitNote()、noteLine()；CR-022 嘅 `note`）：
 * 冇簡介（null、冇欄、得空白）= 唔顯示；太長就逐個字加到「…」剛好放得落。純函數，量度由外面注入
 */
import type { CatalogTrack } from '@r-gram/catalog';
import { PHONE_TYPOGRAPHY } from '../../stage/layouts/typography';
import { ELLIPSIS } from '../../utils/fitText';

/** 簡介嘅字重（設計稿 MIXED、正常字重；淨係 `SongNote` 用，歌單欄經版面字重表讀，S-742） */
export const NOTE_WEIGHT = PHONE_TYPOGRAPHY.weights.regular;

/** 有簡介先有字（trim 之後空 = 冇） */
export const noteOf = ({ note }: Pick<CatalogTrack, 'note'>): string | null => {
    const text = note?.trim() ?? '';
    return text === '' ? null : text;
};

/** 放得落照出；否則逐個字（code point）加，直到再加一個連「…」就超出 */
export const fitNote = (
    text: string,
    maxWidth: number,
    widthOf: (text: string) => number,
): string => {
    if (widthOf(text) <= maxWidth) return text;
    let head = '';
    for (const char of text) {
        if (widthOf(`${head}${char}${ELLIPSIS}`) > maxWidth) break;
        head += char;
    }
    return `${head}${ELLIPSIS}`;
};
