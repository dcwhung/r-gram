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

    it('should swallow a failed load', async () => {
        const failure = Promise.reject(new Error('offline'));
        const load = vi.fn(() => failure);
        expect(() => createCatalogRefresh(load)()).not.toThrow();
        await expect(failure).rejects.toThrow();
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
