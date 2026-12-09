import { act, render, screen, waitFor } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { testMv } from '../mv/testing/testMv';
import { testPlayback } from '../playback/testing/testPlayback';
import { installFakeFonts, removeFakeFonts } from '../utils/testing/fakeFonts';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

vi.mock('../components/disc/VinylLayerWarmup', () => ({
    VinylLayerWarmup: () => <g data-testid="groove-warmup" />,
}));

/** catalog 未到：Preload 一直喺度 */
const pendingStartup = (): StartupDeps => ({
    loadCatalog: () => new Promise(() => undefined),
    loadFonts: () => Promise.resolve(),
    loadImage: () => Promise.resolve(true),
});

const readyStartup = (): StartupDeps => ({
    loadCatalog: () =>
        Promise.resolve({ status: 'ready', source: 'network', document: sampleDocument() }),
    loadFonts: () => Promise.resolve(),
    loadImage: () => Promise.resolve(true),
});

/*
 * S-313：兩款黑膠嘅靜止層開 app 就預先砌，第一次轉去 EP 唔會頓。旗佔住主線，瀏覽器有空嘅時間正正係
 * Preload 收尾（Chromium 量到喺嗰度砌會拖慢 Preload 完成），所以旗淡走先開始
 */
describe('App groove warm-up', () => {
    beforeEach(() => {
        installFakeFonts();
        // 減少動態效果：旗即時拆走
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
    });
    afterEach(() => {
        removeFakeFonts();
        vi.unstubAllGlobals();
    });

    it('should not prepare the groove layers while the preload flag is up', async () => {
        render(<App playback={testPlayback()} mv={testMv()} startup={pendingStartup()} />);
        await act(async () => {});
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByTestId('groove-warmup')).toBeNull();
    });

    it('should prepare the groove layers once the preload flag has gone', async () => {
        render(<App playback={testPlayback()} mv={testMv()} startup={readyStartup()} />);
        await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
        expect(screen.getByTestId('groove-warmup')).toBeInTheDocument();
    });

    // U-34：主頁紋理喺 Preload 期間開始畫（唔係等旗淡走）
    it('should start painting the home textures while the preload flag is up', async () => {
        const warmTextures = vi.fn(() => new Promise<void>(() => {}));
        render(
            <App
                playback={testPlayback()}
                mv={testMv()}
                startup={{ ...pendingStartup(), warmTextures }}
            />,
        );
        await act(async () => {});
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(warmTextures).toHaveBeenCalledTimes(1);
    });
});
