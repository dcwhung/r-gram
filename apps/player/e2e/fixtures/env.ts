/*
 * E2E 嘅 build 變數：同 `npm run build:e2e`（`vite build --mode e2e`）讀同一份 `.env.e2e`，假主機只寫一次。
 */
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

/** `apps/player`（Vite root，`.env.e2e` 同 package.json 喺度） */
export const APP_DIR = fileURLToPath(new URL('../..', import.meta.url));

/** `vite build --mode e2e` 嘅 mode 名（Vite 跟佢揀 `.env.e2e`） */
export const E2E_MODE = 'e2e';

const env = loadEnv(E2E_MODE, APP_DIR, 'VITE_');

const requireUrl = (name: string): URL => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`${name} is not set in apps/player/.env.e2e`);
    return new URL(value);
};

/** 播放端 build 入面嘅 catalog 網址（假主機） */
export const CATALOG_URL = requireUrl('VITE_CATALOG_URL');

/** 假主機：catalog、封面、音檔全部喺度，由 route 答 */
export const FAKE_ORIGIN = CATALOG_URL.origin;

/**
 * e2e build 注入嘅播放端版本：`.env.e2e` 固定（唔係 package.json），截圖基準唔會跟發佈升版本變
 *（vite.config.ts 淨係 e2e mode 用呢個值）
 */
export const APP_VERSION = (() => {
    const value = env.VITE_APP_VERSION_OVERRIDE?.trim();
    if (!value) throw new Error('VITE_APP_VERSION_OVERRIDE is not set in apps/player/.env.e2e');
    return value;
})();
