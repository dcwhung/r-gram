import { useMemo } from 'react';
import type { InfoLayout } from '../../stage/layouts';
import type { TextMeasure } from '../../utils/textMeasure';
import { fitNote } from './noteLine';

/** 設計稿 infoParts()：簡介用 MIXED、正常字重 */
const NOTE_WEIGHT = 400;

interface SongNoteProps {
    info: InfoLayout;
    /** 簡介（`noteOf()`，有字先畫） */
    text: string;
    /** 基線 */
    y: number;
    measure: TextMeasure;
}

/**
 * 單曲簡介一行（Functional Spec D201；設計稿第 26 版補一 noteLine()）：太長就截斷加「…」，唔過歌名右界
 *（唱臂泊位）。讀屏照讀（普通 `<text>`，跟喺歌名之後，D202）
 */
export const SongNote = ({ info, text, y, measure }: SongNoteProps) => {
    const { note, song } = info;
    const shown = useMemo(() => {
        const font = {
            family: 'mixed',
            size: note.size,
            weight: NOTE_WEIGHT,
            spacing: note.spacing,
        } as const;
        return fitNote(text, song.maxRight - note.x, (line) => measure(line, font));
    }, [text, note, song.maxRight, measure]);
    return (
        <text
            data-part="song-note"
            className="info-note"
            x={note.x}
            y={y}
            fontSize={note.size}
            letterSpacing={note.spacing}
        >
            {shown}
        </text>
    );
};
