// @vitest-environment node
import { join } from 'node:path';
import { loadConfigFromFile } from 'vite';

/*
 * B-065 ②：vite.config.ts 連佢 import 嘅 src 檔都要喺 Vite 嘅 native config loader（`--configLoader native`，
 * Node 直接 import、唔經 bundle）下載入得到：相對 import 要寫明 `.ts` 副檔名，Node 唔會自己補。
 */
const APP_ROOT = join(import.meta.dirname, '../..');

describe('vite.config.ts', () => {
    it('should load with the native config loader', async () => {
        const loaded = await loadConfigFromFile(
            { command: 'build', mode: 'production' },
            join(APP_ROOT, 'vite.config.ts'),
            APP_ROOT,
            'silent',
            undefined,
            'native',
        );
        expect(loaded?.config.plugins).toBeDefined();
    });
});
