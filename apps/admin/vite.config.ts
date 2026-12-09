import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { mediaOriginOf, withMediaConnectSrc } from './src/build/mediaCsp';

/*
 * 管理端（T-116：同步頁）。正式：Worker 以 static assets 出 `dist/`（apps/api/wrangler.toml `[assets]`），同 API 同源。
 * 本機改 UI（可選）：`npm run dev -w apps/api`（https://localhost:8787）+ `npm run dev -w apps/admin`（http://localhost:5174）。
 * /api、/auth、/catalog 轉去 wrangler dev；Worker 嘅 same-origin 守門要 Origin = WORKER_ORIGIN，所以 proxy 改寫 Origin。
 * 登入：先喺 https://localhost:8787 登入（cookie 唔分 port）
 */
const WORKER_DEV_ORIGIN = process.env.ADMIN_API_ORIGIN ?? 'https://localhost:8787';
const DEV_PORT = 5174;
const PROXIED_PATHS = ['/api', '/auth', '/catalog'];

interface ProxyRequest {
    getHeader: (name: string) => unknown;
    setHeader: (name: string, value: string) => void;
}

const proxyEntry = {
    target: WORKER_DEV_ORIGIN,
    // wrangler dev --local-protocol https 用自簽 cert
    secure: false,
    configure: (proxy: { on: (event: 'proxyReq', fn: (req: ProxyRequest) => void) => void }) =>
        proxy.on('proxyReq', (req) => {
            if (req.getHeader('origin')) req.setHeader('origin', WORKER_DEV_ORIGIN);
        }),
};

const WRANGLER_TOML = fileURLToPath(new URL('../api/wrangler.toml', import.meta.url));
const HEADERS_FILE = '_headers';

/**
 * backlog B-092 ⑤：build 出嚟嘅 `_headers`（由 public/ 抄）connect-src 收窄到 MEDIA_BASE 嘅 origin（src/build/mediaCsp.ts）。
 * 本機 `npm run dev -w apps/api` 都用 wrangler.toml 嘅 MEDIA_BASE：`.dev.vars` 改咗 MEDIA_BASE 嘅話，封面要跟住改呢度先攞到
 */
const mediaCsp = (): Plugin => ({
    name: 'r-gram-media-csp',
    apply: 'build',
    writeBundle: ({ dir }) => {
        const file = join(dir ?? 'dist', HEADERS_FILE);
        const origin = mediaOriginOf(readFileSync(WRANGLER_TOML, 'utf8'));
        writeFileSync(file, withMediaConnectSrc(readFileSync(file, 'utf8'), origin));
    },
});

export default defineConfig({
    plugins: [react(), mediaCsp()],
    server: {
        port: DEV_PORT,
        proxy: Object.fromEntries(PROXIED_PATHS.map((path) => [path, proxyEntry])),
    },
    test: {
        name: '@r-gram/admin',
        globals: true,
        environment: 'jsdom',
        setupFiles: ['./tests/setup.ts'],
        include: ['src/**/*.test.{ts,tsx}'],
    },
});
