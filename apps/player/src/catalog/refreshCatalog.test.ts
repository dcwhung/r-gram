import { CATALOG_STORAGE_KEY } from '../config/storageKeys';
import { defaultCatalogDeps } from './defaultDeps';
import { loadCatalog } from './loader';
import { createCatalogRefresh, revalidating } from './refreshCatalog';
import { FIXTURE_CATALOG_URL, jsonResponse, sampleDocument } from './testing/catalogFixtures';

/*
 * B-062：歌詞檔 404 = 手上嘅 catalog 舊咗，重新攞一次內容檔（一個 session 一次），
 * 越過瀏覽器 60 秒嘅 HTTP cache（`no-cache` = 帶 ETag 問 Worker），攞到就存本機
 */
const UNHANDLED_REJECTION = 'unhandledRejection';
type RejectionListener = (reason: unknown) => void;

/**
 * 測試喺 Node 跑，有 `process`；但播放端 app tsconfig 冇 Node 型別（`.node.test.ts` 又會因
 * `defaultDeps` 嘅 `import.meta.env` 過唔到 typecheck），所以淨係聲明用到嗰兩個方法
 */
const nodeProcess = (
    globalThis as unknown as {
        process: {
            on: (event: typeof UNHANDLED_REJECTION, listener: RejectionListener) => unknown;
            off: (event: typeof UNHANDLED_REJECTION, listener: RejectionListener) => unknown;
        };
    }
).process;

const nextMacrotask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

describe('createCatalogRefresh', () => {
    it('should load the catalog only once per session', () => {
        const load = vi.fn(() => Promise.resolve());
        const refresh = createCatalogRefresh(load);
        refresh();
        refresh();
        expect(load).toHaveBeenCalledOnce();
    });

    /*
     * B-141 ①、review S-719：要證明 refresh 自己接住失敗，唔可以喺測試入面 await 同一個 promise（咁樣測試本身
     * 就接咗，拎走 `.catch` 都照過），亦唔睇實作點樣接（`.catch`、`.then(_, fn)`、`async` + `try` / `await`
     * 都得）：直接聽 Node 嘅 `unhandledRejection`，讓出一個 macrotask（Node 清完 microtask 先判定冇人接），
     * 再斷言一個都冇。
     */
    it('should leave no unhandled rejection when the load fails', async () => {
        const unhandled: unknown[] = [];
        const record = (reason: unknown) => unhandled.push(reason);
        nodeProcess.on(UNHANDLED_REJECTION, record);
        try {
            const failing = createCatalogRefresh(() => Promise.reject(new Error('offline')));
            expect(failing).not.toThrow();
            await nextMacrotask();
        } finally {
            nodeProcess.off(UNHANDLED_REJECTION, record);
        }
        expect(unhandled).toEqual([]);
    });
});

describe('revalidating', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('should ask the Worker again instead of the HTTP cache and keep the fresh copy', async () => {
        const fetchStub = vi.fn(() => Promise.resolve(jsonResponse(sampleDocument())));
        vi.stubGlobal('fetch', fetchStub);
        localStorage.removeItem(CATALOG_STORAGE_KEY);
        const deps = revalidating({ ...defaultCatalogDeps(), url: FIXTURE_CATALOG_URL });
        await expect(loadCatalog(deps)).resolves.toMatchObject({ source: 'network' });
        expect(fetchStub).toHaveBeenCalledWith(
            FIXTURE_CATALOG_URL,
            expect.objectContaining({ cache: 'no-cache' }),
        );
        expect(localStorage.getItem(CATALOG_STORAGE_KEY)).not.toBeNull();
    });
});
