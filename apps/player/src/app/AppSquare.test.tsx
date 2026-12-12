import type { CatalogDocument } from '@r-gram/catalog';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CatalogLoadResult } from '../catalog/loader';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { createTestMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { DESIGN_WIDTH } from '../stage/fitStage';
import { PHONE_LAYOUT } from '../stage/layouts';
import { SQUARE } from '../stage/layouts/square';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

/** 唱片夾嘅 play：讀屏名講埋會播邊首（B-088 ③） */
const PLAY = /^播放(《|$)/;
/** 觸控目標下限（CSS px；D230 重試掣） */
const MIN_TOUCH_PX = 44;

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

/** 減少動態效果（Preload、電視即時）；主要輸入 = 手指或者滑鼠（HomeView 唔分，D223） */
const stubMedia = (coarse = true) =>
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

/** 旋鈕喺邊（HomeView 950、手機 1784）：認版面用 */
const knobY = (part: (name: string) => Element | null) =>
    Number(part('knob-hit')?.getAttribute('cy'));

afterEach(() => vi.unstubAllGlobals());

/* T-093g（CR-031 D222、D223）：HomeView 範圍（520–568 × 520–568）直接入 App：HomeScene 用 SQUARE，舞台 1080 × 1080 */
describe('App HomeView square stage', () => {
    it.each([
        [544, 544, true],
        [544, 530, true],
        [530, 544, true],
        [544, 544, false],
        [544, 530, false],
    ])(
        'should lay the home scene out from the square table at %i × %i (touch: %s)',
        async (w, h, coarse) => {
            stubMedia(coarse);
            setViewport(w, h);
            const { part } = await renderHome();
            expect(knobY(part)).toBe(SQUARE.knob.y);
            expect(screen.getByTestId('stage')).not.toHaveAttribute('inert');
            expect(screen.queryByText('請將裝置轉回直向，繼續使用')).toBeNull();
            expect(part('pane')).toBeNull();
        },
    );

    it('should fit the 1080 × 1080 stage on the 544 × 544 screen', async () => {
        stubMedia();
        setViewport(544, 544);
        const { stageHeight } = await renderHome();
        expect(stageHeight()).toBe('1080.0000');
    });

    it('should keep the phone table on a phone', async () => {
        stubMedia();
        setViewport(393, 852);
        const { part } = await renderHome();
        expect(knobY(part)).toBe(PHONE_LAYOUT.knob.y);
    });

    it('should open the arc list, the booklet and the front-panel TV over the square stage', async () => {
        stubMedia();
        setViewport(544, 544);
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        expect(part('booklet')).not.toBeNull();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await userEvent.click(button('觀看 MV'));
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(part('tv-square-plate')).not.toBeNull();
    });

    it('should keep the phone TV on a phone', async () => {
        stubMedia();
        setViewport(393, 852);
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('觀看 MV'));
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(part('tv-square-plate')).toBeNull();
    });
});

/* Preload 跟 HV_PRELOAD；失敗設計稿冇畫，跟手機排法（D230） */
describe('App HomeView preload', () => {
    beforeEach(() => {
        stubMedia();
        setViewport(544, 544);
    });

    it('should show the square preload while loading', async () => {
        const { container } = renderApp(startup(() => new Promise(() => {})));
        expect(await screen.findByRole('progressbar')).toBeInTheDocument();
        expect(container.querySelector('.preload-svg')).toHaveAttribute('viewBox', '0 0 1080 1080');
        const { bar } = SQUARE.preload;
        expect(container.querySelector('[data-part="bar-fill"]')).toHaveAttribute(
            'd',
            `M${bar.x} ${bar.y}h${bar.width}`,
        );
    });

    it('should put the failure message and a retry button of at least 44 CSS px from the square table', async () => {
        const loadCatalog = () =>
            Promise.resolve<CatalogLoadResult>({ status: 'unavailable', failure: 'network' });
        const { container } = renderApp(startup(loadCatalog));
        expect(await screen.findByRole('alert')).toHaveAttribute(
            'y',
            String(SQUARE.preload.failure.message.y),
        );
        const hit = container.querySelector('.preload-retry [data-part="hit"]');
        const cssPx = (Number(hit?.getAttribute('height')) * 544) / DESIGN_WIDTH;
        expect(cssPx).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
        expect(button('重試')).toBeInTheDocument();
    });
});

/*
 * 轉模式（例如電腦視窗拉入 HomeView 範圍再拉出）：播放、MV、歌書、歌單照舊；focus 跟過去；電視已升起唔再升
 */
describe('App HomeView mode changes', () => {
    beforeEach(() => {
        stubMedia();
        setViewport(544, 544);
    });

    const roundTrip = async (part: (name: string) => Element | null) => {
        await resize(544, 530);
        expect(knobY(part)).toBe(SQUARE.knob.y);
        expect(screen.getByTestId('stage')).not.toHaveAttribute('inert');
        await resize(393, 852);
        expect(knobY(part)).toBe(PHONE_LAYOUT.knob.y);
        await resize(876, 612);
        expect(part('pane')).not.toBeNull();
        await resize(544, 544);
        expect(part('pane')).toBeNull();
        expect(knobY(part)).toBe(SQUARE.knob.y);
    };

    it('should keep the music playing through square, phone, open landscape and back', async () => {
        const { audio, part } = await renderHome();
        await playFirstTrack();
        const playing = audio.controller.getSnapshot();
        const plays = audio.element.plays.length;
        await roundTrip(part);
        expect(audio.element.paused).toBe(false);
        expect(audio.element.plays).toHaveLength(plays);
        expect(audio.controller.getSnapshot()).toEqual(playing);
    });

    it('should keep the MV playing and the TV up through the round trip', async () => {
        const { tv, part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('觀看 MV'));
        const plays = tv.element.plays.length;
        await resize(393, 852);
        expect(screen.getByRole('group', { name: 'MV 電視' })).toHaveClass('tv--risen');
        await resize(544, 544);
        expect(screen.getByRole('group', { name: 'MV 電視' })).toHaveClass('tv--risen');
        expect(part('tv-square-plate')).not.toBeNull();
        expect(tv.element.paused).toBe(false);
        expect(tv.element.plays).toHaveLength(plays);
    });

    it('should keep the booklet open through the round trip', async () => {
        const { part } = await renderHome();
        await playFirstTrack();
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await roundTrip(part);
        expect(part('booklet')).not.toBeNull();
    });

    it('should keep the arc list open through the round trip', async () => {
        const { part } = await renderHome();
        await userEvent.click(button('開啟歌單'));
        const songs = screen.getAllByRole('button', { name: PLAY }).length;
        await roundTrip(part);
        expect(screen.getAllByRole('button', { name: PLAY })).toHaveLength(songs);
    });

    it('should keep the focus on the same control between the square and the split stage', async () => {
        await renderHome();
        button('觀看 MV').focus();
        await resize(876, 612);
        expect(document.activeElement).toBe(button('觀看 MV'));
        expect(document.activeElement?.closest('[data-pane]')).toHaveAttribute('data-pane', 'left');
        await resize(544, 544);
        expect(document.activeElement).toBe(button('觀看 MV'));
        expect(document.activeElement?.closest('[data-pane]')).toBeNull();
    });
});
