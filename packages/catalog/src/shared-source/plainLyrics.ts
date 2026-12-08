/*
 * 現場歌嘅歌詞當純文字（Functional Spec CR-021 D186）：有時間標記嘅歌詞 JSON（API-072）→ 純文字 JSON。
 * 次序不變；空白行同 spacer 變分段（連續幾個當一個，頭尾嘅拎走），同純文字歌詞嘅規則一樣
 */
import type { LyricsJson, PlainLyricLine } from '../lrc/parseLrc';

const BREAK: PlainLyricLine = { text: '' };

const isBlank = (text: string): boolean => text.trim() === '';

export const plainLyricsJson = (lyrics: LyricsJson): LyricsJson => {
    if (!lyrics.synced) return lyrics;
    const lines: PlainLyricLine[] = [];
    let pendingBreak = false;
    for (const { text } of lyrics.lines) {
        if (isBlank(text)) {
            pendingBreak = lines.length > 0;
            continue;
        }
        if (pendingBreak) lines.push({ ...BREAK });
        pendingBreak = false;
        lines.push({ text });
    }
    return { synced: false, lines };
};
