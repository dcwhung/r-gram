/*
 * 播放端共用嘅「封面載入失敗」記錄（Functional Spec D202；Technical Spec「CR-023 → 碟面」；R-41）：
 * 同一張封面喺主頁、碟疊、細唱片機、拎住嘅碟出現，只要一處 `onError`，全部同時換失敗碟面。
 * 記錄嘅係網址：網址變咗（例如換咗 catalog）自然重新試。React 用 useSyncExternalStore 訂閱
 */
import { useCallback, useSyncExternalStore } from 'react';

const failed = new Set<string>();
const listeners = new Set<() => void>();

const notify = () => {
    listeners.forEach((listener) => listener());
};

/** 一張圖載入失敗（`<image>` 嘅 onError） */
export const markCoverFailed = (href: string): void => {
    if (failed.has(href)) return;
    failed.add(href);
    notify();
};

export const isCoverFailed = (href: string): boolean => failed.has(href);

export const subscribeCoverFailures = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

/** 測試用：清走記錄 */
export const resetCoverFailures = (): void => {
    failed.clear();
    notify();
};

/** 要畫嘅圖（縮圖、大封面，有就算）全部失敗先算失敗（D202）；一張都冇 = 唔算 */
export const allCoversFailed = (hrefs: readonly (string | null | undefined)[]): boolean => {
    const drawn = hrefs.filter((href): href is string => Boolean(href));
    return drawn.length > 0 && drawn.every(isCoverFailed);
};

/** 呢張圖失敗咗未（一處失敗，所有用同一網址嘅地方一齊知） */
export const useCoverFailed = (href: string): boolean =>
    useSyncExternalStore(subscribeCoverFailures, () => isCoverFailed(href));

/** 網址之間嘅分隔（網址唔會有換行）：用嚟將陣列變成一個 memo key */
const KEY_SEPARATOR = '\n';

/** `allCoversFailed` 嘅 hook 版；陣列每次 render 都係新嘅，所以用內容做 key */
export const useCoversFailed = (hrefs: readonly (string | null)[]): boolean => {
    const key = hrefs.map((href) => href ?? '').join(KEY_SEPARATOR);
    const snapshot = useCallback(
        () => allCoversFailed(key.split(KEY_SEPARATOR).filter(Boolean)),
        [key],
    );
    return useSyncExternalStore(subscribeCoverFailures, snapshot);
};
