import { CATALOG_STORAGE_KEY } from '../config/storageKeys';
import { defaultCatalogDeps } from './defaultDeps';
import { loadCatalog } from './loader';
import { createCatalogRefresh, revalidating } from './refreshCatalog';
import { FIXTURE_CATALOG_URL, jsonResponse, sampleDocument } from './testing/catalogFixtures';

/*
 * B-062：歌詞檔 404 = 手上嘅 catalog 舊咗，重新攞一次內容檔（一個 session 一次），
 * 越過瀏覽器 60 秒嘅 HTTP cache（`no-cache` = 帶 ETag 問 Worker），攞到就存本機
 */
describe('createCatalogRefresh', () => {
    it('should load the catalog only once per session', () => {
        const load = vi.fn(() => Promise.resolve());
        const refresh = createCatalogRefresh(load);
        refresh();
        refresh();
        expect(load).toHaveBeenCalledOnce();
    });

    /*
     * B-141 ①：要證明 refresh 自己接住失敗，唔可以喺測試入面 await 同一個 promise（咁樣測試本身就接咗，
     * 拎走 `.catch` 都照過）。改為睇 refresh 有冇向失敗嘅 promise 掛 rejection handler：
     * `.catch(fn)`、`.then(_, fn)`、`await` 都係經 `then` 掛第二個參數。冇掛嘅話呢度 fail，
     * vitest 亦會報 unhandled rejection。
     */
    it('should swallow a failed load by attaching a rejection handler', () => {
        const failure = Promise.reject(new Error('offline'));
        const then = vi.spyOn(failure, 'then');
        expect(() => createCatalogRefresh(() => failure)()).not.toThrow();
        const handlers = then.mock.calls.map(([, onRejected]) => onRejected);
        expect(handlers).toContainEqual(expect.any(Function));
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
