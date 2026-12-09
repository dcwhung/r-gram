/*
 * 本機儲存（A-011）：catalog 副本、收藏、播放模式、續播記錄、更新防 loop 共用。
 * 封鎖網站資料時連讀 `localStorage` 呢個屬性都會拋錯；私密瀏覽、爆 quota 時讀寫都可能拋錯。
 * 呢度一律食咗：讀唔到 = 預設，寫唔到就算（今次照用記憶體嗰份，只係下次開 app 唔記得）。
 * 各模組只畀自己嘅 `parse`（驗 shape、轉型）。
 */

/** `localStorage`／`sessionStorage` 用到嘅部分（唔用 DOM 嘅 `Storage` 型別：Node 測試都用得） */
export interface KeyValueStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}

/** 仲要刪得（續播記錄播完就清走） */
export interface RemovableStorage extends KeyValueStorage {
    removeItem(key: string): void;
}

/** 瀏覽器嘅 `localStorage`；攞唔到（封鎖網站資料會拋錯）= null */
export const browserStorage = (): Storage | null => {
    try {
        return globalThis.localStorage ?? null;
    } catch {
        return null;
    }
};

/** 讀 key → `JSON.parse` → `parse`（驗 shape）；冇記錄、壞咗、讀唔到 = fallback */
export const readJson = <T>(
    storage: KeyValueStorage | null,
    key: string,
    parse: (value: unknown) => T,
    fallback: T,
): T => {
    try {
        const raw = storage?.getItem(key);
        return raw ? parse(JSON.parse(raw)) : fallback;
    } catch {
        return fallback;
    }
};

/** 寫 JSON；寫唔到（滿咗、封鎖咗）就算 */
export const writeJson = (storage: KeyValueStorage | null, key: string, value: unknown): void => {
    try {
        storage?.setItem(key, JSON.stringify(value));
    } catch {
        // 私密瀏覽或者空間滿：今次照用記憶體嗰份
    }
};
