import { IDLE_FALLBACK_MS, IDLE_STEP_FALLBACK_MS, IDLE_TIMEOUT_MS } from '../config/limits';

/**
 * 瀏覽器有空先行 `callback`；回傳取消函數。冇 requestIdleCallback（Safari）就遲 IDLE_FALLBACK_MS 先行。
 */
export const onIdle = (
    callback: () => void,
    fallbackMs: number = IDLE_FALLBACK_MS,
): (() => void) => {
    if (typeof globalThis.requestIdleCallback === 'function') {
        const handle = globalThis.requestIdleCallback(() => callback(), {
            timeout: IDLE_TIMEOUT_MS,
        });
        return () => globalThis.cancelIdleCallback(handle);
    }
    const timer = setTimeout(callback, fallbackMs);
    return () => clearTimeout(timer);
};

/**
 * 每件 `items` 用一個空檔行一次 `run`（照次序）；回傳取消函數。大工作拆開，唔會一次過變成一個好長嘅 long task
 *（T-150：7 款紋理一個 callback 畫晒 = 4 倍減速下 > 2 秒）。冇 requestIdleCallback：第一件遲 IDLE_FALLBACK_MS，
 * 之後每件只讓一讓
 */
export const onIdleEach = <T>(items: readonly T[], run: (item: T) => void): (() => void) => {
    let cancel = () => {};
    let cancelled = false;
    const step = (index: number, fallbackMs: number) => {
        if (index >= items.length) return;
        cancel = onIdle(() => {
            if (cancelled) return;
            run(items[index] as T);
            step(index + 1, IDLE_STEP_FALLBACK_MS);
        }, fallbackMs);
    };
    step(0, IDLE_FALLBACK_MS);
    return () => {
        cancelled = true;
        cancel();
    };
};
