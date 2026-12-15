/*
 * 「有新版本」（T-109 版本掣）嘅截圖：E2E 冇 Service Worker（`serviceWorkers: 'block'`），app 亦冇測試開關，
 * 所以喺開頁之前用 init script 換走 `navigator.serviceWorker`（唔改 app code）：
 *   - `register()` 回一個 registration，`waiting` 已經有同一個 sw.js 嘅新版 → workbox-window 喺註冊之後
 *     發 `waiting` → vite-plugin-pwa（prompt 模式）叫 `onNeedRefresh` → UpdateManager 記住有新版
 *   - sessionStorage 寫低「啱啱因為新版 reload 過」（reloadGuard，30 秒內唔再自動換）：開 app 期間唔會自動換版
 *     （真機嘅防 loop 路徑，W-049），Preload 完 UpdateManager 先出版本掣
 * 假 SW 永遠唔會接管頁面（冇 controllerchange），唔會 reload；測試唔好㩒版本掣。
 */
import type { Page } from '@playwright/test';
import { UPDATE_RELOAD_STORAGE_KEY } from '../../src/config/storageKeys';

export const installFakeUpdate = (page: Page) =>
    page.addInitScript((guardKey) => {
        class FakeWorker extends EventTarget {
            readonly state = 'installed';
            constructor(readonly scriptURL: string) {
                super();
            }
            postMessage() {}
        }
        class FakeRegistration extends EventTarget {
            readonly installing = null;
            readonly active = null;
            readonly scope = new URL('/', location.href).href;
            constructor(readonly waiting: FakeWorker) {
                super();
            }
            update() {
                return Promise.resolve(this);
            }
        }
        class FakeContainer extends EventTarget {
            readonly controller = null;
            readonly ready = new Promise<never>(() => {});
            register(url: string | URL) {
                const worker = new FakeWorker(new URL(String(url), location.href).href);
                return Promise.resolve(new FakeRegistration(worker));
            }
            getRegistration() {
                return Promise.resolve(undefined);
            }
            startMessages() {}
        }
        const container = new FakeContainer();
        Object.defineProperty(Navigator.prototype, 'serviceWorker', {
            configurable: true,
            get: () => container,
        });
        sessionStorage.setItem(guardKey, String(Date.now()));
    }, UPDATE_RELOAD_STORAGE_KEY);
