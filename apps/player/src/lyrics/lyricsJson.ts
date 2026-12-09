/*
 * 歌詞檔（Technical Spec API-072）嘅播放端小工具。形狀檢查 parseLyricsJson() 喺 @r-gram/catalog，
 * 同產生佢嘅 toLyricsJson() 放埋一齊（audit A-013）
 */
import type { LyricsJson } from '@r-gram/catalog';

/** 有冇字（全部空白 = 當冇歌詞） */
export const hasWords = (lyrics: LyricsJson): boolean =>
    lyrics.lines.some((line) => line.text.trim() !== '');
