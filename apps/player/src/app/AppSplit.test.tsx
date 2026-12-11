import type { CatalogDocument } from '@r-gram/catalog';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CatalogLoadResult } from '../catalog/loader';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { createTestMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { SPLIT_PRELOAD } from '../stage/layouts/duoSplit';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

/** 唱片夾嘅 play：讀屏名講埋會播邊首（B-088 ③） */
const PLAY = /^播放(《|$)/;
/** 一屏最多 Tab 幾多下（防止無限循環） */
const MAX_TABS = 60;

/** `apollo-18` 第 1 首有 MV */
const catalogWithMv = (): CatalogDocument => {
    const document = sampleDocument();
    const first = document.albums[0]?.tracks[0];
    if (first) first.mv = 'apollo-18/01.mp4';
    return document;
};

/** 減少動態效果（Preload、電視即時）；主要輸入：手指或者滑鼠 */
const stubMedia = (coarse: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({
            matches: query.includes('reduced-motion') || (coarse && query.includes('coarse')),
        })),
    );

const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

const resize = (width: number, height: number) =>
    act(() => {
        setViewport(width, height);
        window.dispatchEvent(new Event('resize'));
    });

const startup = (
    loadCatalog: () => Promise<CatalogLoadResult> = () =>
        Promise.resolve({ status: 'ready', source: 'network', document: catalogWithMv() }),
): StartupDeps => ({
    loadCatalog,
    loadFonts: () => Promise.resolve(),
    loadImage: () => Promise.resolve(true),
});

const renderApp = (deps: StartupDeps = startup()) => {
    const audio = createTestPlayback();
    const tv = createTestMv({ reduceMotion: true });
    const { container } = render(<App playback={audio.controller} startup={deps} mv={tv.mv} />);
    const pane = (side: 'left' | 'right') =>
        container.querySelector(`[data-part="pane"][data-pane="${side}"]`);
    const height = () =>
        container
            .querySelector<HTMLElement>('[data-testid="stage-frame"]')
            ?.style.getPropertyValue('--stage-height-units');
    return { container, audio, tv, pane, height };
};

const renderHome = async () => {
    const app = renderApp();
    await screen.findByRole('button', { name: '開啟歌單' });
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    return app;
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });

const playFirstTrack = async () => {
    await userEvent.click(button('開啟歌單'));
    await userEvent.click(button(PLAY));
};

/* T-091f（CR-030 D220）：stageMode = split 先用 Duo 打開・橫舞台；直度照舊 */
describe('App split stage', () => {
    it.each([
        ['Duo open landscape (touch)', 876, 612, true],
        ['desktop landscape (mouse)', 1920, 1080, false],
    ])('should open the split stage on %s', async (_name, width, height, coarse) => {
        stubMedia(coarse);
        setViewport(width, height);
        const { pane, height: stageHeight } = await renderHome();
        expect(pane('left')).not.toBeNull();
        expect(pane('right')).not.toBeNull();
        expect(stageHeight()).toBe('755.0000');
    });

    it('should keep the phone stage on a portrait phone', async () => {
        stubMedia(true);
        const { pane, height } = await renderHome();
        expect(pane('left')).toBeNull();
        expect(Number(height())).toBeGreaterThanOrEqual(1920);
    });

    it('should keep playing while the viewport turns between portrait and split', async () => {
        stubMedia(true);
        const { audio, pane } = await renderHome();
        await playFirstTrack();
        const playing = audio.controller.getSnapshot();
        const plays = audio.element.plays.length;
        expect(audio.element.paused).toBe(false);
        await resize(876, 612);
        expect(pane('right')).not.toBeNull();
        await resize(393, 852);
        expect(pane('right')).toBeNull();
        expect(audio.element.paused).toBe(false);
        expect(audio.element.plays).toHaveLength(plays);
        expect(audio.controller.getSnapshot()).toEqual(playing);
    });

    it('should reach the controls of both panes with the keyboard', async () => {
        stubMedia(true);
        setViewport(876, 612);
        await renderHome();
        const reached = new Set<string>();
        for (let tab = 0; tab < MAX_TABS; tab += 1) {
            await userEvent.tab();
            const side = document.activeElement?.closest('[data-part="pane"]');
            if (side instanceof SVGElement) reached.add(side.dataset.pane ?? '');
        }
        expect(reached).toEqual(new Set(['left', 'right']));
        expect(button('開啟歌單').closest('[data-pane]')).toHaveAttribute('data-pane', 'right');
        expect(button('觀看 MV').closest('[data-pane]')).toHaveAttribute('data-pane', 'left');
    });
});

describe('App split preload', () => {
    beforeEach(() => {
        stubMedia(true);
        setViewport(876, 612);
    });

    it('should show the split stage preload while loading', async () => {
        const { container } = renderApp(startup(() => new Promise(() => {})));
        expect(await screen.findByRole('progressbar')).toBeInTheDocument();
        expect(container.querySelector('.preload-svg')).toHaveAttribute('viewBox', '0 0 1080 755');
        const { bar } = SPLIT_PRELOAD;
        expect(container.querySelector('[data-part="bar-fill"]')).toHaveAttribute(
            'd',
            `M${bar.x} ${bar.y}h${bar.width}`,
        );
    });

    it('should offer a retry that the keyboard reaches with a ring outside the frame', async () => {
        const loadCatalog = vi.fn(() =>
            Promise.resolve<CatalogLoadResult>({ status: 'unavailable', failure: 'network' }),
        );
        const { container } = renderApp(startup(loadCatalog));
        expect(await screen.findByRole('alert')).toHaveAttribute(
            'y',
            String(SPLIT_PRELOAD.failure.message.y),
        );
        await userEvent.tab();
        const retry = button('重試');
        expect(retry).toHaveFocus();
        const hit = container.querySelector('.preload-retry-hit');
        const frame = container.querySelector('.preload-retry-frame');
        expect(Number(hit?.getAttribute('height'))).toBeGreaterThan(
            Number(frame?.getAttribute('height')),
        );
        await userEvent.keyboard('{Enter}');
        expect(loadCatalog).toHaveBeenCalledTimes(2);
    });
});

describe('App split MV TV', () => {
    beforeEach(() => {
        stubMedia(true);
        setViewport(876, 612);
    });

    it('should raise the TV across both panes and give the focus back to the MV button', async () => {
        const { container } = await renderHome();
        const layer = () => container.querySelector('[data-part="home-layer"]');
        await playFirstTrack();
        await userEvent.click(button('觀看 MV'));
        const tv = screen.getByRole('group', { name: 'MV 電視' });
        expect(tv.querySelector('[data-part="tv-side-panel"]')).not.toBeNull();
        expect(tv.contains(document.activeElement)).toBe(true);
        expect(layer()).toHaveAttribute('inert');
        await userEvent.click(button('關閉電視'));
        expect(screen.queryByRole('group', { name: 'MV 電視' })).toBeNull();
        expect(layer()).not.toHaveAttribute('inert');
        expect(document.activeElement).toBe(button('觀看 MV'));
    });

    // S-866、S-868：電視開住時轉機：MV 照播（冇停、冇再叫 play），電視一出就係升完嘅樣
    it('should keep the MV playing and the TV up while the viewport turns', async () => {
        const { tv } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('觀看 MV'));
        const plays = tv.element.plays.length;
        expect(tv.element.paused).toBe(false);
        await resize(393, 852);
        const group = screen.getByRole('group', { name: 'MV 電視' });
        expect(group).toHaveClass('tv--risen');
        expect(group.querySelector('[data-part="tv-side-panel"]')).toBeNull();
        await resize(876, 612);
        expect(screen.getByRole('group', { name: 'MV 電視' })).toHaveClass('tv--risen');
        expect(tv.element.paused).toBe(false);
        expect(tv.element.plays).toHaveLength(plays);
    });
});

/* B-167 / S-869（T-095）：電腦拉視窗轉舞台，focus 跟返新舞台入面同一粒掣，唔跌去 body */
describe('App stage change focus', () => {
    beforeEach(() => {
        stubMedia(false);
        setViewport(1080, 1920);
    });

    it('should keep the focus on the same control between the phone and the split stage', async () => {
        const { pane } = await renderHome();
        button('觀看 MV').focus();
        await resize(1920, 1080);
        expect(pane('left')).not.toBeNull();
        expect(document.activeElement).toBe(button('觀看 MV'));
        expect(document.activeElement?.closest('[data-pane]')).toHaveAttribute('data-pane', 'left');
        await resize(1080, 1920);
        expect(pane('left')).toBeNull();
        expect(document.activeElement).toBe(button('觀看 MV'));
    });

    // W-160：直度 →「請打直」→ 直度：HomeScene 冇重建，只係 inert（Chromium blur 去 body，jsdom 手動模擬）
    it('should focus the same control again after the rotate cover on the phone stage', async () => {
        await renderHome();
        const mv = button('觀看 MV');
        mv.focus();
        await resize(1200, 1000);
        expect(screen.getByTestId('stage')).toHaveAttribute('inert');
        act(() => mv.blur());
        await act(() => Promise.resolve());
        await resize(1080, 1920);
        expect(document.activeElement).toBe(mv);
    });

    it('should bring the focus back after the window was too narrow for a while', async () => {
        setViewport(1920, 1080);
        await renderHome();
        button('開啟歌單').focus();
        await resize(1280, 1024);
        expect(screen.getByTestId('stage')).toHaveAttribute('inert');
        expect(document.activeElement).toBe(document.body);
        await resize(1920, 1080);
        expect(document.activeElement).toBe(button('開啟歌單'));
    });
});
