/*
 * 續播記錄（Functional Spec D12、D36 ①、D99 ③；Technical Spec「播放端本機資料」`rgram.resume.v1`；T-062）：
 * 唱片機入面嗰隻碟、嗰首歌同播到邊，重開 app 回到嗰度（唔自動播）。拎住另一隻碟唔記（D58 ③）：記嘅係播放狀態，
 * 唔係畫面。播完最後一首（`ended`）或者放低隻碟（`idle`）就清走：重開 app = 未揀歌。
 * 每個讀寫都包 try/catch：私密瀏覽、空間滿、封鎖咗都唔影響播放，只係下次開 app 唔記得。
 */
import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { RESUME_SAVE_INTERVAL_S } from '../config/limits';
import { RESUME_STORAGE_KEY } from '../config/storageKeys';
import { readJson, type RemovableStorage, writeJson } from '../utils/storage';
import type { PlaybackState, PlaybackStatus } from './playbackState';

/** `favourites` = 由 Favourites 碟載入（隊列係收藏，唔係首歌原本嗰隻碟） */
export type ResumeSource = 'album' | 'favourites';

export interface ResumeRecord {
    albumId: string;
    trackId: string;
    positionSec: number;
    /** 未知 = null（進度圈由 0 開始） */
    durationSec: number | null;
    source: ResumeSource;
}

export type ResumeStorage = RemovableStorage;

const SOURCES: readonly unknown[] = ['album', 'favourites'];

const isTime = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0;

const isRecord = (value: unknown): value is ResumeRecord => {
    if (typeof value !== 'object' || value === null) return false;
    const { albumId, trackId, positionSec, durationSec, source } = value as Record<string, unknown>;
    return (
        typeof albumId === 'string' &&
        typeof trackId === 'string' &&
        isTime(positionSec) &&
        (durationSec === null || isTime(durationSec)) &&
        SOURCES.includes(source)
    );
};

/** 冇記錄、壞咗（shape 唔啱）、或者讀唔到 = null */
const toRecord = (value: unknown): ResumeRecord | null => (isRecord(value) ? value : null);

export const readResume = (storage: ResumeStorage | null): ResumeRecord | null =>
    readJson(storage, RESUME_STORAGE_KEY, toRecord, null);

/** 私密瀏覽或者空間滿：今次照播，只係下次開 app 唔記得 */
const writeResume = (storage: ResumeStorage | null, record: ResumeRecord): void =>
    writeJson(storage, RESUME_STORAGE_KEY, record);

export const clearResume = (storage: ResumeStorage | null): void => {
    try {
        storage?.removeItem(RESUME_STORAGE_KEY);
    } catch {
        // 同上
    }
};

/** 有歌載入（播緊、暫停、載入失敗）先有記錄；播完、冇歌 = null（D99 ③） */
const KEPT: readonly PlaybackStatus[] = ['playing', 'paused', 'error'];

export const recordOf = (playback: PlaybackState): ResumeRecord | null => {
    const { status, albumId, trackId, positionSec, durationSec } = playback;
    if (!KEPT.includes(status) || !albumId || !trackId) return null;
    const source = albumId === FAVOURITES_ALBUM_ID ? 'favourites' : 'album';
    return { albumId, trackId, positionSec, durationSec, source };
};

export interface ResumeWriter {
    /**
     * 播放狀態每次變都叫：換歌、換狀態即刻寫；同一首播緊就隔 RESUME_SAVE_INTERVAL_S 先寫；
     * 唔係播緊（暫停、載入失敗）位置一變就寫：暫停時拖細段、暫停後先到嘅位置都要記準（B-138）
     */
    note(playback: PlaybackState): void;
}

interface Written {
    record: ResumeRecord | null;
    status: PlaybackStatus;
}

/** 播緊先節流（每秒幾次 timeupdate）；停咗冇連續更新，任何位置變化都係用戶動作或者最後位置 */
const positionMoved = (last: ResumeRecord, record: ResumeRecord, status: PlaybackStatus) => {
    const moved = Math.abs(record.positionSec - last.positionSec);
    return status === 'playing' ? moved >= RESUME_SAVE_INTERVAL_S : moved > 0;
};

const needsWrite = (last: Written, record: ResumeRecord, status: PlaybackStatus) =>
    last.record === null ||
    last.status !== status ||
    last.record.albumId !== record.albumId ||
    last.record.trackId !== record.trackId ||
    last.record.durationSec !== record.durationSec ||
    positionMoved(last.record, record, status);

/** `storage` = null（測試、攞唔到 localStorage）：乜都唔寫 */
export const createResumeWriter = (storage: ResumeStorage | null): ResumeWriter => {
    let last: Written = { record: null, status: 'idle' };
    return {
        note(playback) {
            const record = recordOf(playback);
            if (!record) {
                if (last.record) clearResume(storage);
                last = { record: null, status: playback.status };
                return;
            }
            if (!needsWrite(last, record, playback.status)) return;
            writeResume(storage, record);
            last = { record, status: playback.status };
        },
    };
};
