import { render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import userEvent from '@testing-library/user-event';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { DEF } from '../components/metal/defIds';
import { createTestMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { DESK_POINTER_QUERY } from '../stage/deviceClass';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

/** 開 app 載入：catalog 未返（Preload 停住）或者即刻返 */
const startup = (pending = false): StartupDeps => ({
    loadCatalog: () =>
        pending
            ? new Promise(() => {})
            : Promise.resolve({ status: 'ready', source: 'network', document: sampleDocument() }),
    loadFonts: () => Promise.resolve(),
    loadImage: () => Promise.resolve(true),
});

/**
 * 減少動態效果（Preload、電視即時）；主要輸入：滑鼠或者觸控板（DESK_POINTER_QUERY）定手指。
 * 回個可以改嘅 query，模擬主要輸入改變（例如平板接觸控板）
 */
const stubMedia = (fine: boolean) => {
    const desk = Object.assign(new EventTarget(), { matches: fine });
    const coarse = Object.assign(new EventTarget(), { matches: !fine });
    vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => {
            if (query === DESK_POINTER_QUERY) return desk;
            if (query.includes('coarse')) return coarse;
            return { matches: query.includes('reduced-motion') };
        }),
    );
    return { desk, coarse };
};

const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

const renderApp = (pending = false) => {
    const audio = createTestPlayback();
    const tv = createTestMv({ reduceMotion: true });
    return render(<App playback={audio.controller} startup={startup(pending)} mv={tv.mv} />);
};

const renderHome = async () => {
    const app = renderApp();
    await screen.findByRole('button', { name: '開啟歌單' });
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    return app;
};

const frame = () => screen.getByTestId('stage-frame');
const pageBackdrop = () => document.documentElement.style.getPropertyValue('--stage-backdrop');
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** 弧線歌單嘅 play（唱片夾，B-088 ③） */
const PLAY = /^播放(《|$)/;

/* CR-033（T-172）：電腦用 Duo 打開・橫版面，加機身同枱面；Duo、平板唔變 */
describe('App desktop machine body', () => {
    it('should draw the body on a desktop window with a mouse', async () => {
        stubMedia(true);
        setViewport(1440, 900);
        const { container } = await renderHome();
        expect(frame()).toHaveClass('stage-frame--desk');
        expect(container.querySelector('[data-part="pane"][data-pane="left"]')).not.toBeNull();
        // D241：成部機一塊漸層，每屏唔畫自己嘅底色
        expect(container.querySelector('[data-part="pane-backdrop"]')).toBeNull();
        expect(container.querySelectorAll(`rect[fill="url(#${DEF.stage})"]`)).toHaveLength(1);
        // D245（用戶 2026-12-14）：有紙紋，全機一塊
        expect(container.querySelectorAll(`rect[fill="url(#${DEF.grain})"]`)).toHaveLength(1);
    });

    // D240：枱面色由開 app 起（D244：Preload 喺機身入面）到開住歌書都唔變
    it('should keep the table colour from the Preload to the booklet', async () => {
        stubMedia(true);
        setViewport(1440, 900);
        renderApp(true);
        expect(await screen.findByRole('progressbar')).toBeInTheDocument();
        expect(frame()).toHaveClass('stage-frame--desk');
        expect(pageBackdrop()).toBe('var(--color-desk-table)');
    });

    it('should keep the table colour while the arc list dims the body', async () => {
        stubMedia(true);
        setViewport(1920, 1080);
        await renderHome();
        await userEvent.click(button('開啟歌單'));
        expect(button(PLAY)).toBeInTheDocument();
        expect(pageBackdrop()).toBe('var(--color-desk-table)');
    });

    it.each([
        ['a touch tablet', false, 1180, 820],
        ['an open iPhone Duo with a fine pointer', true, 876, 612],
    ])('should leave %s as it was', async (_name, fine, width, height) => {
        stubMedia(fine);
        setViewport(width, height);
        const { container } = await renderHome();
        expect(frame()).not.toHaveClass('stage-frame--desk');
        expect(container.querySelectorAll('[data-part="pane-backdrop"]')).toHaveLength(2);
        expect(pageBackdrop()).toBe('var(--color-stage)');
    });

    // D243：主要輸入改變即時轉，唔使重新載入（舞台唔重建：focus 留喺同一粒掣）
    it('should put the body on and off as the primary pointer changes', async () => {
        const { desk, coarse } = stubMedia(false);
        setViewport(1440, 900);
        await renderHome();
        const mv = button('觀看 MV');
        mv.focus();
        act(() => {
            desk.matches = true;
            coarse.matches = false;
            desk.dispatchEvent(new Event('change'));
        });
        expect(frame()).toHaveClass('stage-frame--desk');
        expect(document.activeElement).toBe(mv);
        act(() => {
            desk.matches = false;
            coarse.matches = true;
            desk.dispatchEvent(new Event('change'));
        });
        expect(frame()).not.toHaveClass('stage-frame--desk');
        expect(document.activeElement).toBe(mv);
    });
});
