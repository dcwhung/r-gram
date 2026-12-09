/*
 * 歌曲文字規則版本（review W-076 方案 A，backlog B-098 ①；Technical Spec「tracks.text_source_etag」⚠️ 2026-12-09）。
 * 「規則」= 由 `.txt` 嘅 bytes 到 D1 嘅 credit、歌詞同歌詞 JSON 嘅全部解析（parseSongText()、songOf()、歌詞 JSON）。
 * 規則一改（同一個檔會解析出唔同結果）就加 1，連 `apps/api` 嘅 patch version：同步見到 text_source_etag 唔係
 * 「而家嘅 ETag + 而家嘅版本」就重新讀，所以唔使再加 migration 清 ETag（0002、0003 嘅做法）；
 * Workers Build「先 migrate、後 deploy」中間舊 Worker 寫低嘅係舊版本，新 Worker 照樣會再讀。
 * 歷史：1 = 第一版；2 = 標籤段跳空行（0002，2026-11-27）；3 = 時間標記歌詞嘅空行 spacer（0003，T-136）。
 * 冇版本後綴嘅舊值（2026-12-09 之前寫低）當過期：部署之後第一次同步逐首重新讀一次。
 */

export const SONG_TEXT_RULES_VERSION = 3;

/** text_source_etag 要記嘅值：R2 httpEtag + 規則版本（只會用嚟比較相等，唔使拆返） */
export const songTextSourceTag = (
    etag: string,
    version: number = SONG_TEXT_RULES_VERSION,
): string => `${etag}#r${version}`;
