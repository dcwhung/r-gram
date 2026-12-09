/*
 * 攞一首歌嘅歌詞檔（Technical Spec API-072、數據流「歌詞」）：GET → JSON → parseLyricsJson()。
 * 永遠唔 reject：網絡錯、HTTP 錯、讀到一半斷咗、形狀唔啱、超時、被 abort 一律 failed（歌書顯示「未能載入歌詞」）。
 * 404 = missing（backlog B-062）：手上嘅 catalog 舊咗（60 秒內或者本機備份）而歌詞檔啱啱被刪，歌書當冇歌詞。
 * 用 cors（同圖片一樣，backlog B-071 ②）：Worker 對播放端 origin 回 CORS header，Service Worker 先 cache 得（CacheFirst）。
 * IO 由外面注入（fetch、超時），可以直接 unit test。
 */
import type { LyricsJson } from '@r-gram/catalog';
import { parseLyricsJson } from './lyricsJson';

export type LyricsFetch = (url: string, init: RequestInit) => Promise<Response>;

export interface LyricsLoadDeps {
    fetch: LyricsFetch;
    /** 請求連讀 body 嘅上限 */
    timeoutMs: number;
    /** 外面唔再要（歌書收埋、換咗歌） */
    signal?: AbortSignal;
}

export type LyricsLoadResult =
    { status: 'ready'; lyrics: LyricsJson } | { status: 'missing' } | { status: 'failed' };

const HTTP_NOT_FOUND = 404;
const MISSING: LyricsLoadResult = { status: 'missing' };
const FAILED: LyricsLoadResult = { status: 'failed' };

const read = async (response: Response): Promise<LyricsLoadResult> => {
    if (response.status === HTTP_NOT_FOUND) return MISSING;
    if (!response.ok) return FAILED;
    const lyrics = parseLyricsJson(await response.json());
    return lyrics ? { status: 'ready', lyrics } : FAILED;
};

export const loadLyrics = async (url: string, deps: LyricsLoadDeps): Promise<LyricsLoadResult> => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, deps.timeoutMs);
    deps.signal?.addEventListener('abort', abort);
    try {
        return await read(await deps.fetch(url, { mode: 'cors', signal: controller.signal }));
    } catch {
        return FAILED;
    } finally {
        clearTimeout(timer);
        deps.signal?.removeEventListener('abort', abort);
    }
};
