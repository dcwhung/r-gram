/*
 * 同步回應（Technical Spec API-033、API-034；CR-007「同步嘅設計」；以 apps/api 嘅實際回應為準，CR-008）
 */
import type { ReleaseCategory } from '../schema/releaseCategory';
import type { CoverJob, PendingRemoval } from '../sync/types';
import type { CheckItem } from './checkItem';

export type SyncFolderStatus = 'new' | 'known' | 'duplicate';

export interface SyncFolderItem {
    folder: string;
    id: string;
    category: ReleaseCategory;
    categoryNo: number;
    status: SyncFolderStatus;
}

/** API-033 嘅專輯移除候選 */
export interface MissingAlbum {
    kind: 'album';
    albumId: string;
    folder: string;
    title: string;
}

/** API-033 GET /api/sync */
export interface SyncOverview {
    folders: SyncFolderItem[];
    invalid: { folder: string; code: string; message: string }[];
    duplicateIds: { id: string; folders: string[] }[];
    missingAlbums: MissingAlbum[];
    truncated: boolean;
    /** 媒體 bucket 嘅公開網址（`/` 結尾）：封面來源 = mediaBase + key */
    mediaBase: string;
}

export interface SyncedTrack {
    trackId: string;
    no: number;
    title: string;
}

export interface FailedTrack {
    no: number;
    trackId: string | null;
    code: string;
    message: string;
}

/** API-034 回應嘅 album */
export interface SyncedAlbum {
    id: string;
    folder: string;
    title: string;
    year: number | null;
    category: ReleaseCategory;
    categoryNo: number;
    created: boolean;
}

/** API-034 POST /api/sync/folders/:folder */
export interface FolderSyncResult {
    album: SyncedAlbum;
    added: SyncedTrack[];
    updated: SyncedTrack[];
    unchanged: number;
    failed: FailedTrack[];
    checks: CheckItem[];
    pendingRemovals: PendingRemoval[];
    coverJobs: CoverJob[];
    more: boolean;
    nextFrom: number | null;
    truncated: boolean;
}
