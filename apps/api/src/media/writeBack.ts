/*
 * 寫返媒體 bucket 再同步（T-106；Technical Spec「寫返媒體 bucket」；Functional Spec D75）：API-019（`info.txt`）
 * 同 API-041（歌曲文字）共用嘅最後兩步（B-081 ⑤，S-190）。檢查（資料夾、key、內容）由 route 做完先嚟。
 * - putMediaText()：版本唔啱 = route 自己嘅 409 STALE，乜都唔寫
 * - runFolderSync()（同 API-034 一樣，由 `from` 起）：出錯 = 同步嘅錯誤回應；檔已經寫咗，下次同步會補返（bucket 係唯一來源）
 */
import type { Context } from 'hono';
import type { AppEnv } from '../app';
import { syncError } from '../sync/errors';
import type { FolderTarget } from '../sync/folderTarget';
import { runFolderSync, type FolderSyncResult } from '../sync/syncFolder';
import { putMediaText, type MediaTextTarget } from './writeText';

export interface WriteBack {
    folder: FolderTarget;
    media: MediaTextTarget;
    text: string;
    /** 讀入時嘅 ETag；null = 新檔 */
    etag: string | null;
    /** 同步由邊個歌號起 */
    from: number;
}

export interface WrittenBack {
    /** 寫入後嘅 httpEtag */
    etag: string;
    sync: FolderSyncResult;
}

/** 寫檔 → 同步資料夾；擋住 = 錯誤回應（版本唔啱用 `stale()`） */
export const writeBackAndSync = async (
    c: Context<AppEnv>,
    write: WriteBack,
    stale: () => Response,
): Promise<WrittenBack | Response> => {
    const etag = await putMediaText(c.env.MEDIA, write.media, write.text, write.etag);
    if (etag === null) return stale();
    const sync = await runFolderSync(c, write.folder, write.from);
    if (typeof sync === 'string') return syncError(c, sync);
    return { etag, sync };
};
