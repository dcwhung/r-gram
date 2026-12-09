import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { zhHant } from './src/i18n/zh-Hant.ts';
import { catalogCaching, catalogWorkerOrigin } from './src/pwa/catalogCaching.ts';
import { appManifest, iconLinks, NAVIGATE_FALLBACK_DENYLIST } from './src/pwa/manifest.ts';
import { remoteFontCaching, remoteFontUrl, withRemoteFont } from './src/styles/fontSource.ts';

// package.json 係版本嘅唯一來源；build 時注入，唔使 runtime fetch
const PACKAGE_JSON = new URL('./package.json', import.meta.url);
const { version: APP_VERSION } = JSON.parse(readFileSync(PACKAGE_JSON, 'utf8')) as {
    version: string;
};

// PWA 名稱同描述係介面文字：由語言檔嚟（Functional Spec FR-037），唔喺呢度同 index.html 寫死
const APP_NAME = zhHant.app.name;
const APP_DESCRIPTION = zhHant.app.description;

const HTML_ESCAPES: Readonly<Record<string, string>> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
};
/** 佔位符會落入 HTML 屬性：文字入面有 `"` 或者 `&` 都唔可以整爛個屬性 */
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (char) => HTML_ESCAPES[char] ?? char);

// index.html 入面嘅佔位符（JS 未跑都要有，所以喺 HTML 層換）
const HTML_PLACEHOLDERS: Readonly<Record<string, string>> = {
    '%APP_VERSION%': APP_VERSION,
    '%APP_DESCRIPTION%': APP_DESCRIPTION,
};
const injectAppText = (): Plugin => ({
    name: 'inject-app-text',
    transformIndexHtml: (html) => ({
        html: Object.entries(HTML_PLACEHOLDERS).reduce(
            (text, [placeholder, value]) => text.replaceAll(placeholder, escapeHtml(value)),
            html,
        ),
        // favicon 同 iOS 主畫面 icon：路徑只喺 src/pwa/manifest.ts 寫一次（T-039）
        tags: iconLinks().map((attrs) => ({ tag: 'link', attrs, injectTo: 'head' as const })),
    }),
});

/** slab 字體嘅 @font-face 喺呢個檔（main.tsx 直接 import，所以 transform 睇得到） */
const FONTS_CSS = '/src/styles/fonts.css';
const APP_DIR = fileURLToPath(new URL('.', import.meta.url));

/** 遠端字體只收 https（同 fontSource 一致） */
const HTTPS_PROTOCOL = 'https:';
const fontUrlRejection = (value: string): string => {
    if (!URL.canParse(value)) return 'not an absolute URL';
    const url = new URL(value);
    if (url.protocol !== HTTPS_PROTOCOL) return 'not https';
    if (url.username || url.password) return 'contains a username or password';
    return 'contains a backslash';
};

/**
 * B-137：`VITE_FONT_URL` 設咗但 remoteFontUrl 唔收嘅原因（build 警告用）；冇設定或者用得 = null。
 * 收唔收只由 remoteFontUrl 決定，呢度淨係揀講法：帳號密碼同反斜線都係 https 網址，唔可以講「唔係 https」
 */
export const remoteFontWarning = (value: string | undefined): string | null => {
    const trimmed = value?.trim();
    if (!trimmed || remoteFontUrl(trimmed)) return null;
    return `VITE_FONT_URL is not a usable https URL (${fontUrlRejection(trimmed)}); using the bundled font only.`;
};

/**
 * T-044：將 `VITE_FONT_URL`（媒體 bucket 嘅字體檔）寫入 fonts.css 嘅 `src`。CSS 讀唔到 env，所以喺 build 時換；
 * `pre`：要喺 Vite 處理 CSS（解析 url()、hash 檔名）之前。設咗但用唔到（remoteFontWarning）就警告兼當冇設定。
 */
const remoteFont = (value: string | undefined): Plugin => ({
    name: 'remote-font',
    enforce: 'pre',
    configResolved: (config) => {
        const warning = remoteFontWarning(value);
        if (warning) config.logger.warn(warning);
    },
    transform: (code, id) =>
        id.split('?')[0]?.endsWith(FONTS_CSS)
            ? { code: withRemoteFont(code, value), map: null }
            : null,
});

/**
 * B-135：圖片同歌詞嘅離線 cache 規則跟 `VITE_CATALOG_URL` 嘅 origin（catalogCaching）。設咗但唔係 https 絕對網址
 *（例如測試 catalog 嘅相對路徑）就冇規則：唔擋 build，只係警告
 */
const catalogUrlCheck = (value: string | undefined): Plugin => ({
    name: 'catalog-url-check',
    configResolved: (config) => {
        if (value?.trim() && !catalogWorkerOrigin(value)) {
            config.logger.warn(
                `VITE_CATALOG_URL is not an absolute https URL; catalog images and lyrics will not be cached offline.`,
            );
        }
    },
});

export default defineConfig(({ mode }) => {
    // build 變數（.env.example）：喺 config 入面用嘅要自己讀（import.meta.env 只係 app code 先有）
    const env = loadEnv(mode, APP_DIR, 'VITE_');
    const fontUrl = env.VITE_FONT_URL;
    return {
        // Vitest 共用呢份 config，所以測試都睇到同一個 define
        define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
        plugins: [
            react(),
            injectAppText(),
            remoteFont(fontUrl),
            catalogUrlCheck(env.VITE_CATALOG_URL),
            VitePWA({
                // prompt：新 Service Worker 裝好後喺 waiting 等；開 app（Preload）先自動換，用緊 app 唔自己換，㩒版本掣先換（T-039、T-109）
                registerType: 'prompt',
                // public/icons 嘅 png 已經由 globPatterns precache：唔使 plugin 再加一次（唔係就重複兩份）
                includeManifestIcons: false,
                manifest: appManifest({ name: APP_NAME, description: APP_DESCRIPTION }),
                workbox: {
                    globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
                    skipWaiting: false,
                    clientsClaim: true,
                    // 真檔（robots.txt，backlog B-021）唔可以畀導航 fallback 換成 index.html
                    navigateFallbackDenylist: [...NAVIGATE_FALLBACK_DENYLIST],
                    // 隨 app 嘅 Rokkitt（woff2）由 globPatterns precache；遠端字體、catalog 圖片同歌詞由呢度留低
                    //（圖片同歌詞只限 VITE_CATALOG_URL 嗰個 Worker，B-075 ③）
                    runtimeCaching: [
                        ...remoteFontCaching(fontUrl),
                        ...catalogCaching(env.VITE_CATALOG_URL),
                    ],
                },
            }),
        ],
        test: {
            name: '@r-gram/player',
            globals: true,
            environment: 'jsdom',
            setupFiles: ['./tests/setup.ts'],
            include: ['src/**/*.test.{ts,tsx}'],
        },
    };
});
