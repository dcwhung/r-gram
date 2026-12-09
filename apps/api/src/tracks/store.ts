/*
 * tracks / lyrics 表嘅讀寫（全部 parameterised；欄位名只會嚟自常數）。
 * 並發：
 * - 歌詞嘅寫入同寫歌一個 batch（transaction），用 `changes() > 0` 跟住上一句：歌冇改到，歌詞都唔會郁
 * - 同碟撞號由 D1 UNIQUE (album_id, no) 擋，寫入一方按 isNumberTaken() 判斷（同步建立歌曲，T-105）
 * CR-007（D71）：冇副題、手動指定、參考欄；人手新增、改、刪歌（API-020、021、022）拎走；
 * T-106：歌曲文字（API-041）寫返媒體 bucket，內容由同步寫（sync/trackStore.ts）
 */
import { CREDIT_FIELDS, type ReleaseCategory, type SongText } from '@r-gram/catalog';
import { TRACK_RETURNING, type TrackRow } from './rows';
import type { StoredLyrics } from './songText';

/** API-040 / 041 要用嘅欄：歌號、歌名、音檔同歌曲文字檔連結、專輯資料夾同 info_used、而家嘅歌詞（T-106） */
export interface TrackTextRow {
    id: string;
    album_id: string;
    no: number;
    title: string;
    audio_key: string | null;
    text_key: string | null;
    folder: string;
    /** 專輯嘅 info_used：1 = 曲目表由 `info.txt` 嚟（S-183 判斷歌號仲喺唔喺曲目表） */
    info_used: number;
    json_name: string | null;
    line_count: number | null;
    /** CR-022：專輯類別；單曲嘅年份、序號（認歌曲文字檔、新檔名） */
    category: ReleaseCategory;
    year: number | null;
    seq: number | null;
}

export const findTrackText = (db: D1Database, id: string) =>
    db
        .prepare(
            `SELECT t.id, t.album_id, t."no", t.title, t.audio_key, t.text_key, a.folder,
                 a.info_used, l.json_name, l.line_count, a.category, t.year, t.seq
             FROM tracks t JOIN albums a ON a.id = t.album_id
             LEFT JOIN lyrics l ON l.track_id = t.id
             WHERE t.id = ?`,
        )
        .bind(id)
        .first<TrackTextRow>();

/** `names` 入面仲有歌用緊嘅檔（同一段歌詞 = 同一個 hash 檔名）；`names` 最多 100 個（D1 每句參數上限） */
export const usedLyricsFiles = async (db: D1Database, names: readonly string[]) =>
    (
        await db
            .prepare(
                `SELECT DISTINCT json_name FROM lyrics WHERE json_name IN (${names.map(() => '?').join(', ')})`,
            )
            .bind(...names)
            .all<{ json_name: string }>()
    ).results.map(({ json_name }) => json_name);

const creditValues = (song: SongText) =>
    CREDIT_FIELDS.map((field) => song.credits?.[field] ?? null);

/** 上一句有寫到先寫歌詞（冇歌詞就刪走嗰行）；同步（sync/trackStore.ts）都用 */
export const lyricsWrite = (
    db: D1Database,
    trackId: string,
    lyrics: StoredLyrics | null,
    at: string,
) =>
    lyrics
        ? db
              .prepare(
                  `INSERT INTO lyrics (track_id, source, synced, json_name, line_count, updated_at)
                   SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE changes() > 0
                   ON CONFLICT (track_id) DO UPDATE SET source = excluded.source,
                       synced = excluded.synced, json_name = excluded.json_name,
                       line_count = excluded.line_count, updated_at = excluded.updated_at`,
              )
              .bind(
                  trackId,
                  lyrics.source,
                  lyrics.synced ? 1 : 0,
                  lyrics.jsonName,
                  lyrics.lineCount,
                  at,
              )
        : db.prepare('DELETE FROM lyrics WHERE track_id = ? AND changes() > 0').bind(trackId);

/** RETURNING 嘅歌詞狀態係寫歌詞之前嘅；用今次寫入嘅值 */
const withLyrics = (row: TrackRow, lyrics: StoredLyrics | null): TrackRow => ({
    ...row,
    synced: lyrics ? Number(lyrics.synced) : null,
    line_count: lyrics ? lyrics.lineCount : null,
});

const UNIQUE_VIOLATION = 'UNIQUE constraint failed';
/** SQLite 講明撞咗邊個 index 嘅欄：(album_id, no) 係 `tracks.album_id, tracks.no` */
const NUMBER_COLUMN = 'tracks.no';
const ID_COLUMN = 'tracks.id';

const violates = (error: unknown, column: string): boolean =>
    error instanceof Error &&
    error.message.includes(UNIQUE_VIOLATION) &&
    error.message.includes(column);

/** 同碟已有歌用呢個歌號 */
export const isNumberTaken = (error: unknown): boolean => violates(error, NUMBER_COLUMN);
/** 歌 id 已經有人用（PK） */
export const isIdTaken = (error: unknown): boolean => violates(error, ID_COLUMN);

/** 新歌連埋嘅檔（同步建立歌曲，T-105） */
export interface TrackFiles {
    audioKey: string | null;
    mvKey: string | null;
    /** 嗰首歌嘅 `.txt` key（內容有錯都記，文字框要開得返） */
    textKey: string | null;
    /**
     * 匯入咗嘅 `.txt` 嘅來源標記（Technical Spec「tracks.text_source_etag」）：songTextSourceTag()，
     * 即 R2 ETag + 歌曲文字規則版本，唔係淨 ETag；名跟欄名
     */
    textSourceEtag: string | null;
    /** CR-022：單曲嘅年份、序號、簡介（冇 = null） */
    year?: number | null;
    seq?: number | null;
    note?: string | null;
}

export const NO_FILES: TrackFiles = {
    audioKey: null,
    mvKey: null,
    textKey: null,
    textSourceEtag: null,
};

const INSERT_SQL = `
    INSERT INTO tracks (id, album_id, "no", title, composer, lyricist, arranger,
        producer, audio_key, mv_key, text_source_etag, text_key, created_at, updated_at,
        year, seq, note)
    SELECT ?1, a.id, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?13, ?14, ?15, ?16
    FROM albums a WHERE a.id = ?2
    RETURNING ${TRACK_RETURNING}`;

interface TrackIds {
    id: string;
    albumId: string;
    no: number;
}

/** 同步建立歌曲（T-105）：新增一首歌；冇呢張碟 → null。id 或者歌號撞咗會 throw（isIdTaken / isNumberTaken） */
export const insertTrack = async (
    db: D1Database,
    ids: TrackIds,
    song: SongText,
    lyrics: StoredLyrics | null,
    files: TrackFiles = NO_FILES,
): Promise<TrackRow | null> => {
    const now = new Date().toISOString();
    const { audioKey, mvKey, textKey, textSourceEtag } = files;
    const { id, albumId, no } = ids;
    const songValues = [song.title, ...creditValues(song)];
    const fileValues = [audioKey, mvKey, textSourceEtag, textKey];
    const extras = [files.year ?? null, files.seq ?? null, files.note ?? null];
    const insert = db
        .prepare(INSERT_SQL)
        .bind(id, albumId, no, ...songValues, ...fileValues, now, ...extras);
    const statements = lyrics ? [insert, lyricsWrite(db, id, lyrics, now)] : [insert];
    const [inserted] = await db.batch<TrackRow>(statements);
    const row = inserted?.results[0];
    return row ? withLyrics(row, lyrics) : null;
};
