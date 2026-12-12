import type { CatalogDocument } from '@r-gram/catalog';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CatalogLoadResult } from '../catalog/loader';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { createTestMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { DESIGN_HEIGHT } from '../stage/fitStage';
import { PHONE_LAYOUT } from '../stage/layouts';
import { DUO_PANE, DUO_PANE_HEIGHT } from '../stage/layouts/duoPane';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

/** 唱片夾嘅 play：讀屏名講埋會播邊首（B-088 ③） */
const PLAY = /^播放(《|$)/;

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
    const stageHeight = () =>
        container
            .querySelector<HTMLElement>('[data-testid="stage-frame"]')
            ?.style.getPropertyValue('--stage-height-units');
    return { container, audio, tv, part, stageHeight };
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

/** 旋鈕喺邊（闔上・直 1416、手機 1784）：認版面用 */
const knobY = (part: (name: string) => Element | null) =>
    Number(part('knob-hit')?.getAttribute('cy'));

afterEach(() => vi.unstubAllGlobals());

/* T-166c（CR-030 D220）：Duo 闔上・直（426 × 612、466 × 678）直接入 App：HomeScene 用 DUO_PANE，舞台 1080 × 1552 */
describe('App Duo closed stage', () => {
    it.each([
        [426, 612],
        [466, 678],
    ])('should lay the home scene out from the closed pane table at %i × %i', async (w, h) => {
        stubTouch();
        setViewport(w, h);
        const { part, stageHeight } = await renderHome();
        expect(Number(stageHeight())).toBeGreaterThanOrEqual(DUO_PANE_HEIGHT);
        expect(Number(stageHeight())).toBeLessThan(DESIGN_HEIGHT);
        expect(knobY(part)).toBe(DUO_PANE.knob.y);
        expect(part('pane')).toBeNull();
    });

    it('should fit the 1552 stage on the 426 × 612 closed Duo', async () => {
        stubTouch();
        setViewport(426, 612);
        const { stageHeight } = await renderHome();
        expect(stageHeight()).toBe('1552.0000');
    });

    it('should keep the phone table on a phone', async () => {
        stubTouch();
        setViewport(393, 852);
        const { part } = await renderHome();
        expect(knobY(part)).toBe(PHONE_LAYOUT.knob.y);
    });

    it('should open the arc list, the booklet and the TV over the closed pane', async () => {
        stubTouch();
        setViewport(426, 612);
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        expect(part('booklet')).not.toBeNull();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await userEvent.click(button('觀看 MV'));
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        const fit = DUO_PANE.tvFit;
        expect(part('tv-set')?.getAttribute('transform')).toBe(
            `translate(${(fit?.x ?? 0) + DUO_PANE.tv.x * (fit?.scale ?? 1)} ${fit?.y ?? 0}) scale(${fit?.scale ?? 1})`,
        );
    });
});

describe('App Duo closed preload', () => {
    beforeEach(() => {
        stubTouch();
        setViewport(426, 612);
    });

    it('should show the closed pane preload while loading', async () => {
        const { container } = renderApp(startup(() => new Promise(() => {})));
        expect(await screen.findByRole('progressbar')).toBeInTheDocument();
        expect(container.querySelector('.preload-svg')).toHaveAttribute('viewBox', '0 0 1080 1552');
        const { bar } = DUO_PANE.preload;
        expect(container.querySelector('[data-part="bar-fill"]')).toHaveAttribute(
            'd',
            `M${bar.x} ${bar.y}h${bar.width}`,
        );
    });

    it('should put the failure message and the retry button from the closed pane table', async () => {
        const loadCatalog = () =>
            Promise.resolve<CatalogLoadResult>({ status: 'unavailable', failure: 'network' });
        renderApp(startup(loadCatalog));
        expect(await screen.findByRole('alert')).toHaveAttribute(
            'y',
            String(DUO_PANE.preload.failure.message.y),
        );
    });
});

/* 轉機（闔上・直 ⇄ 闔上・橫「請打直」⇄ 打開・橫）：播放、MV、歌書、歌單照舊；focus 跟過去；電視唔再升起 */
describe('App Duo closed rotation', () => {
    beforeEach(() => {
        stubTouch();
        setViewport(426, 612);
    });

    const roundTrip = async () => {
        await resize(612, 426);
        expect(screen.getByTestId('stage')).toHaveAttribute('inert');
        await resize(876, 612);
        expect(document.querySelector('[data-part="pane"]')).not.toBeNull();
        await resize(426, 612);
        expect(document.querySelector('[data-part="pane"]')).toBeNull();
    };

    it('should keep the music playing through closed, closed landscape, open landscape and back', async () => {
        const { audio, part } = await renderHome();
        await playFirstTrack();
        const playing = audio.controller.getSnapshot();
        const plays = audio.element.plays.length;
        await roundTrip();
        expect(knobY(part)).toBe(DUO_PANE.knob.y);
        expect(audio.element.paused).toBe(false);
        expect(audio.element.plays).toHaveLength(plays);
        expect(audio.controller.getSnapshot()).toEqual(playing);
    });

    it('should keep the MV playing and the TV up through the round trip', async () => {
        const { tv } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('觀看 MV'));
        const plays = tv.element.plays.length;
        await roundTrip();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toHaveClass('tv--risen');
        expect(tv.element.paused).toBe(false);
        expect(tv.element.plays).toHaveLength(plays);
    });

    it('should keep the booklet open through the round trip', async () => {
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await roundTrip();
        expect(part('booklet')).not.toBeNull();
    });

    it('should keep the arc list open through the round trip', async () => {
        await renderHome();
        await userEvent.click(button('開啟歌單'));
        const songs = screen.getAllByRole('button', { name: PLAY }).length;
        await roundTrip();
        expect(screen.getAllByRole('button', { name: PLAY })).toHaveLength(songs);
    });

    it('should keep the focus on the same control between the closed and the split stage', async () => {
        await renderHome();
        button('觀看 MV').focus();
        await resize(876, 612);
        expect(document.activeElement).toBe(button('觀看 MV'));
        expect(document.activeElement?.closest('[data-pane]')).toHaveAttribute('data-pane', 'left');
        await resize(426, 612);
        expect(document.activeElement).toBe(button('觀看 MV'));
        expect(document.activeElement?.closest('[data-pane]')).toBeNull();
    });
});
