import { renderHook, waitFor } from '@testing-library/react';
import { refreshCatalogOnce } from '../catalog/refreshCatalog';
import { useLyrics } from './useLyrics';

vi.mock('../catalog/refreshCatalog', () => ({ refreshCatalogOnce: vi.fn() }));

const LYRICS_BASE = 'https://api.example/catalog/v1/lyrics/';
const PLAIN = { synced: false, lines: [{ text: '佔位一' }] };
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR = 500;

const respond = (body: unknown, status: number) =>
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

/** 攞到嘅歌詞會記喺記憶體：每個測試用自己嘅網址 */
const urlFor = (hash: string) => `${LYRICS_BASE}${hash}.json`;

/* Technical Spec 數據流「歌詞」；B-062：歌詞檔 404 = 冇歌詞，兼重新攞一次 catalog */
describe('useLyrics', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.mocked(refreshCatalogOnce).mockClear();
    });

    it('should show no lyrics and refresh the catalog when the file is gone', async () => {
        vi.stubGlobal('fetch', respond({ error: 'NOT_FOUND' }, HTTP_NOT_FOUND));
        const { result } = renderHook(() => useLyrics(urlFor('00000000000000a1')));
        await waitFor(() => expect(result.current).toEqual({ status: 'none' }));
        expect(refreshCatalogOnce).toHaveBeenCalledOnce();
    });

    it('should report a failure without refreshing the catalog on other errors', async () => {
        vi.stubGlobal('fetch', respond(PLAIN, HTTP_SERVER_ERROR));
        const { result } = renderHook(() => useLyrics(urlFor('00000000000000a2')));
        await waitFor(() => expect(result.current).toEqual({ status: 'failed' }));
        expect(refreshCatalogOnce).not.toHaveBeenCalled();
    });

    it('should not ask for anything when the song has no lyrics file', () => {
        const fetchStub = vi.fn();
        vi.stubGlobal('fetch', fetchStub);
        const { result } = renderHook(() => useLyrics(null));
        expect(result.current).toEqual({ status: 'none' });
        expect(fetchStub).not.toHaveBeenCalled();
    });
});
