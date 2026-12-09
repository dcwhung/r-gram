/*
 * 有上限嘅請求（A-021）：catalog loader 同歌詞 loader 共用。`request` 攞一個 signal 去 fetch 同讀 body；
 * 過咗 `timeoutMs` 或者外面嘅 `signal` abort 咗，個 signal 就 abort。完咗（成功、失敗）都清走計時同 listener。
 * 用 `AbortController` + `setTimeout`（唔用 `AbortSignal.any()`／`timeout()`：舊 iOS 冇，唔想因為咁抬高最低版本）。
 * 個 signal 有冇 abort 過，由 `request` 自己睇（例如 catalog 要分 timeout 同網絡錯）。
 */
export interface TimeoutOptions {
    /** 請求連讀 body 嘅上限 */
    timeoutMs: number;
    /** 外面唔再要（例如歌書收埋、換咗歌） */
    signal?: AbortSignal;
}

export const fetchWithTimeout = async <T>(
    request: (signal: AbortSignal) => Promise<T>,
    { timeoutMs, signal }: TimeoutOptions,
): Promise<T> => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, timeoutMs);
    signal?.addEventListener('abort', abort);
    try {
        return await request(controller.signal);
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
    }
};
