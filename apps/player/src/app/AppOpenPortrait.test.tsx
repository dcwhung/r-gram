import type { CatalogDocument } from '@r-gram/catalog';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CatalogLoadResult } from '../catalog/loader';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { createTestMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { DUO_OPEN_PORTRAIT, DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { DUO_PANE } from '../stage/layouts/duoPane';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

/** 唱片夾嘅 play：讀屏名講埋會播邊首（B-088 ③） */
const PLAY = /^播放(《|$)/;
/** 觸控目標最少幾高（pt；WCAG 2.5.5、Apple HIG） */
const MIN_TOUCH_PT = 44;
/** Duo 打開・直（設計稿 POSTURES.openPortrait） */
const OPEN = [612, 876] as const;

/** `apollo-18` 第 1 首有 MV 同歌詞（歌書掣㩒得） */
const catalogWithMv = (): CatalogDocument => {
    const document = sampleDocument();
    const first = document.albums[0]?.tracks[0];
    if (first) {
        first.mv = 'apollo-18/01.mp4';
        first.lyrics = '0123456789abcdef.json';
    }
    return document;
};

/** 減少動態效果（Preload、電視即時）；主要輸入係手指 */
const stubTouch = () =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({
            matches: query.includes('reduced-motion') || query.includes('coarse'),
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
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    const frame = () => container.querySelector<HTMLElement>('[data-testid="stage-frame"]');
    const stageVar = (name: string) => Number(frame()?.style.getPropertyValue(name));
    return { container, audio, tv, part, stageVar };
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

/** 旋鈕喺邊（打開・直 1360、闔上・直 1416、手機 1784）：認版面用 */
const knobY = (part: (name: string) => Element | null) =>
    Number(part('knob-hit')?.getAttribute('cy'));

afterEach(() => vi.unstubAllGlobals());

/* T-167g（CR-030 D220）：Duo 打開・直（612 × 876）直接入 App：OpenPortraitScene，舞台 1080 × 1546 */
describe('App Duo open portrait stage', () => {
    beforeEach(() => {
        stubTouch();
        setViewport(...OPEN);
    });

    it('should lay the home scene out from the open portrait table with the fold', async () => {
        const { part, stageVar } = await renderHome();
        expect(stageVar('--stage-height-units')).toBe(DUO_OPEN_PORTRAIT_HEIGHT);
        expect(knobY(part)).toBe(DUO_OPEN_PORTRAIT.knob.y);
        expect(part('fold')).not.toBeNull();
        expect(part('pane')).toBeNull();
    });

    it('should open the lid booklet and the lid TV', async () => {
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        expect(part('lid-booklet')).not.toBeNull();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await userEvent.click(button('觀看 MV'));
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(part('lid-tv')).not.toBeNull();
    });

    it('should keep the closed table at 426 × 612', async () => {
        setViewport(426, 612);
        const { part } = await renderHome();
        expect(knobY(part)).toBe(DUO_PANE.knob.y);
        expect(part('fold')).toBeNull();
    });
});

describe('App Duo open portrait preload', () => {
    beforeEach(() => {
        stubTouch();
        setViewport(...OPEN);
    });

    it('should show the open portrait preload while loading', async () => {
        const { container } = renderApp(startup(() => new Promise(() => {})));
        expect(await screen.findByRole('progressbar')).toBeInTheDocument();
        expect(container.querySelector('.preload-svg')).toHaveAttribute(
            'viewBox',
            `0 0 1080 ${DUO_OPEN_PORTRAIT_HEIGHT}`,
        );
        const { bar, logo } = DUO_OPEN_PORTRAIT.preload;
        expect(container.querySelector('[data-part="bar-fill"]')).toHaveAttribute(
            'd',
            `M${bar.x} ${bar.y}h${bar.width}`,
        );
        expect(logo.y).toBe(673);
    });

    it('should put the failure from the open portrait table with a 44pt retry', async () => {
        const loadCatalog = vi.fn(() =>
            Promise.resolve<CatalogLoadResult>({ status: 'unavailable', failure: 'network' }),
        );
        const { container, stageVar } = renderApp(startup(loadCatalog));
        expect(await screen.findByRole('alert')).toHaveAttribute(
            'y',
            String(DUO_OPEN_PORTRAIT.preload.failure.message.y),
        );
        const hit = container.querySelector('.preload-retry-hit');
        const unitPx = Number.parseFloat(
            container
                .querySelector<HTMLElement>('[data-testid="stage-frame"]')
                ?.style.getPropertyValue('--u') ?? '',
        );
        expect(stageVar('--stage-height-units')).toBe(DUO_OPEN_PORTRAIT_HEIGHT);
        expect(Number(hit?.getAttribute('height')) * unitPx).toBeGreaterThanOrEqual(MIN_TOUCH_PT);
        expect(Number(hit?.getAttribute('y'))).toBe(
            DUO_OPEN_PORTRAIT.preload.failure.retry.y -
                DUO_OPEN_PORTRAIT.preload.failure.retry.hit / 2,
        );
        await userEvent.tab();
        expect(button('重試')).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(loadCatalog).toHaveBeenCalledTimes(2);
    });
});

/* 轉機（打開・直 ⇄ 打開・橫 ⇄ 闔上・直）：播放、MV、歌書、歌單照舊；focus 跟過去；電視唔再升起 */
describe('App Duo open portrait rotation', () => {
    beforeEach(() => {
        stubTouch();
        setViewport(...OPEN);
    });

    const roundTrip = async () => {
        await resize(876, 612);
        expect(document.querySelector('[data-part="pane"]')).not.toBeNull();
        await resize(426, 612);
        expect(document.querySelector('[data-part="fold"]')).toBeNull();
        await resize(...OPEN);
        expect(document.querySelector('[data-part="pane"]')).toBeNull();
    };

    it('should keep the music playing through open landscape, closed and back', async () => {
        const { audio, part } = await renderHome();
        await playFirstTrack();
        const playing = audio.controller.getSnapshot();
        const plays = audio.element.plays.length;
        await roundTrip();
        expect(knobY(part)).toBe(DUO_OPEN_PORTRAIT.knob.y);
        expect(audio.element.paused).toBe(false);
        expect(audio.element.plays).toHaveLength(plays);
        expect(audio.controller.getSnapshot()).toEqual(playing);
    });

    it('should keep the MV playing and the lid TV up through the round trip', async () => {
        const { tv, part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('觀看 MV'));
        const plays = tv.element.plays.length;
        await roundTrip();
        expect(part('lid-tv')).not.toBeNull();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toHaveClass('tv--risen');
        expect(tv.element.paused).toBe(false);
        expect(tv.element.plays).toHaveLength(plays);
    });

    it('should keep the booklet open through the round trip', async () => {
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await roundTrip();
        expect(part('lid-booklet')).not.toBeNull();
    });

    it('should keep the arc list open through the round trip', async () => {
        await renderHome();
        await userEvent.click(button('開啟歌單'));
        const songs = screen.getAllByRole('button', { name: PLAY }).length;
        await roundTrip();
        expect(screen.getAllByRole('button', { name: PLAY })).toHaveLength(songs);
    });

    it.each([
        ['open landscape', 876, 612],
        ['closed portrait', 426, 612],
    ])('should keep the focus on the same control to %s and back', async (_name, w, h) => {
        await renderHome();
        button('觀看 MV').focus();
        await resize(w, h);
        expect(document.activeElement).toBe(button('觀看 MV'));
        await resize(...OPEN);
        expect(document.activeElement).toBe(button('觀看 MV'));
        expect(document.querySelector('[data-part="fold"]')).not.toBeNull();
    });
});
