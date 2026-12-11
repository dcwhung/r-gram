import { act, fireEvent, render, screen } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitSplitStage } from '../stage/fitSplitStage';
import { orbitTransform } from '../stage/geometry';
import { SPLIT_CONTROLS, SPLIT_DECK } from '../stage/layouts/duoSplit';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { type HomeView, homeView } from './homeView';
import { SplitScene } from './SplitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const handlersOf = () => ({
    onSpindle: vi.fn(),
    onBooklet: vi.fn(),
    onMv: vi.fn(),
    onMode: vi.fn(),
    onCloseList: vi.fn(),
    onTurnStart: vi.fn(),
    onTurn: vi.fn(),
    onTurnEnd: vi.fn(),
    onTurnCancel: vi.fn(),
    onFavourites: vi.fn(),
    onReturnToLoaded: vi.fn(),
    onFavourite: vi.fn(),
    onOpenList: vi.fn(),
    onFocusListTrack: vi.fn(),
    onPlayListTrack: vi.fn(),
});

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const viewOf = (stage: Partial<StageState> = {}, playback: PlaybackState = IDLE_PLAYBACK) =>
    homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );

const scene = (view: HomeView, handlers = handlersOf()) => (
    <StageContext.Provider value={fitSplitStage(876, 612)}>
        <SplitScene view={view} handlers={handlers} measure={estimateTextWidth} />
    </StageContext.Provider>
);

const renderSplit = (view: HomeView = viewOf(), handlers = handlersOf()) => {
    const result = render(scene(view, handlers));
    const panes = () => [...result.container.querySelectorAll<SVGSVGElement>('[data-part="pane"]')];
    /** 左屏內容（最上面嗰個左屏）同右屏唱機 */
    const left = () => panes()[2] as SVGSVGElement;
    const right = () => panes()[1] as SVGSVGElement;
    const part = (name: string, within: ParentNode) =>
        within.querySelector<SVGElement>(`[data-part="${name}"]`);
    const parts = (name: string, within: ParentNode) => [
        ...within.querySelectorAll<SVGElement>(`[data-part="${name}"]`),
    ];
    return { ...result, left, right, part, parts };
};

const centre = (circle: Element | null) => [circle?.getAttribute('cx'), circle?.getAttribute('cy')];

/*
 * T-091d（CR-030 D220；設計稿 scene() part = 'controls'、SPLIT_CONTROLS）：左屏 = 螺絲、字母盤、旋鈕、♥、
 * 三粒細掣、分欄歌單欄、碟名歌名同版本號；數值以左屏自己嘅 1080 × 1552 座標計
 */
describe('SplitScene left pane', () => {
    // SPLIT_CONTROLS.KNOB_X 300；DUO_CLOSED.KNOB_Y 1416
    it('should put the knob at (300, 1416)', () => {
        const { left, part } = renderSplit();
        expect(centre(part('knob-hit', left()))).toEqual(['300', '1416']);
    });

    // DUO_CLOSED.BUTTON_Y [1056, 1186, 1316]
    it('should stack the three small buttons like the closed pane', () => {
        const { left, part } = renderSplit();
        const buttons = part('small-buttons', left()) as SVGElement;
        const hits = [...buttons.querySelectorAll('[data-part="hit"]')].map(centre);
        const x = String(SPLIT_CONTROLS.buttons.items[0]?.x);
        expect(hits).toEqual([
            [x, '1056'],
            [x, '1186'],
            [x, '1316'],
        ]);
    });

    // SPLIT_CONTROLS.SCREWS [[62, 62], [62, 1552 − 62]]
    it('should screw only the two left corners', () => {
        const { left } = renderSplit();
        const screws = [...left().querySelectorAll('[data-part="screw"] > circle:first-child')];
        expect(screws.map(centre)).toEqual([
            ['62', '62'],
            ['62', '1490'],
        ]);
    });

    // 設計稿 VERSION = { x: 1008, y: 118 }（左屏右上）
    it('should write the album name and the version at the top', () => {
        const { left, part } = renderSplit();
        expect(part('album-title', left())).toHaveTextContent('APOLLO-18');
        expect(part('version', left())).toHaveAttribute('x', '1008');
        expect(part('version', left())).toHaveAttribute('y', '118');
    });

    // 設計稿 scene() part = 'controls'：螺絲 → 字母盤 → 旋鈕 → ♥ → 細掣 → 歌單欄 → 資訊
    it('should paint the dial under the buttons, the grid and the info', () => {
        const { left } = renderSplit();
        const order = [...left().querySelectorAll('[data-part]')]
            .map((element) => element.getAttribute('data-part'))
            .filter((name) =>
                [
                    'screws',
                    'dial-plate',
                    'knob-hit',
                    'small-buttons',
                    'track-grid',
                    'info',
                ].includes(name ?? ''),
            );
        expect(order).toEqual([
            'screws',
            'dial-plate',
            'knob-hit',
            'small-buttons',
            'track-grid',
            'info',
        ]);
    });

    it('should list the shown album right under its name before a song is chosen', () => {
        const { left, parts } = renderSplit();
        expect(parts('held-number', left()).map((text) => text.getAttribute('y'))).toEqual([
            '325',
            '375',
            '425',
        ]);
    });

    // COLUMN_ALWAYS：播緊照留歌單欄（手機收埋），欄頂讓位畀歌名（topSong 440）
    it('should keep the grid below the song name while the shown album plays', () => {
        const { left, parts } = renderSplit(viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING));
        expect(parts('held-number', left())[0]).toHaveAttribute('y', '465');
    });

    it('should hide the small buttons while the dial is open', () => {
        const { left, part } = renderSplit(viewOf({ scene: 'discChange' }));
        expect(part('chrome-buttons', left())).toHaveAttribute('data-hidden', 'true');
    });

    it('should change the play mode from its small button', () => {
        const handlers = handlersOf();
        renderSplit(viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING), handlers);
        fireEvent.click(screen.getByRole('button', { name: /播放模式/ }));
        expect(handlers.onMode).toHaveBeenCalledTimes(1);
    });
});

/** 旋鈕感應圈喺螢幕上：圓心 (200, 600)、半徑 50 px */
const CENTRE = { x: 200, y: 600 };
const RADIUS_PX = 50;
const at = (deg: number) => ({
    clientX: CENTRE.x + RADIUS_PX * 2 * Math.cos((deg * Math.PI) / 180),
    clientY: CENTRE.y + RADIUS_PX * 2 * Math.sin((deg * Math.PI) / 180),
    pointerId: 1,
});

/* 左屏旋鈕擰緊時寫 liveTurn，右屏碟疊讀（同一個 liveTurn；設計稿：字母盤喺左屏，碟疊喺右屏唱機） */
describe('SplitScene knob and stack', () => {
    const { orbit } = SPLIT_DECK;
    const { scale } = SPLIT_CONTROLS;
    /** 兩隻碟 = 兩格：成條刻度弧 = 一格 */
    const step = scale.toDeg - scale.fromDeg;

    it('should move the stack on the right with the finger on the left knob', () => {
        const { left, right, part } = renderSplit(viewOf({ scene: 'discChange' }));
        const hit = part('knob-hit', left()) as Element;
        hit.getBoundingClientRect = () =>
            ({
                left: CENTRE.x - RADIUS_PX,
                top: CENTRE.y - RADIUS_PX,
                width: RADIUS_PX * 2,
                height: RADIUS_PX * 2,
            }) as DOMRect;
        const disc = () =>
            right().querySelector<SVGElement>('[data-part="stack-disc"][data-album="apollo-18"]');
        const knob = screen.getByRole('slider', { name: '選擇唱片' });
        expect(disc()?.style.transform).toBe(orbitTransform(SPLIT_DECK, orbit.startDeg, 1));
        fireEvent.pointerDown(knob, at(0));
        fireEvent.pointerMove(knob, at(step * 0.25));
        expect(disc()?.style.transform).toBe(
            orbitTransform(SPLIT_DECK, orbit.startDeg - orbit.stepDeg * 0.25, 1),
        );
        fireEvent.pointerUp(knob, at(step * 0.25));
        expect(disc()?.style.transform).toBe(orbitTransform(SPLIT_DECK, orbit.startDeg, 1));
    });
});

const mockReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

/*
 * 拎住另一隻碟（S-810；設計稿 part = 'deck' 嘅 miniTurntable()、heldGhost()）：細唱片機喺右屏（SPLIT_DECK.MINI y 190），
 * 㩒佢返去時手上隻碟嘅替身由轉盤滑返碟疊（手機喺 TopGroup／SwapMachine）
 */
describe('SplitScene holding another disc', () => {
    const HOLDING = viewOf({ viewAlbumId: 'room' }, PLAYING);
    const BACK = viewOf({ selectedTrackId: 'apollo-18-01' }, PLAYING);

    beforeEach(() => {
        vi.useFakeTimers();
        mockReducedMotion(false);
    });
    afterEach(() => vi.useRealTimers());

    it('should show the mini turntable in the turntable pane', () => {
        const { left, right, part } = renderSplit(HOLDING);
        expect(part('mini-turntable', right())).toHaveAttribute('data-hidden', 'false');
        expect(part('mini-hit', right())).toHaveAttribute(
            'y',
            String(SPLIT_DECK.miniTurntable.y - SPLIT_DECK.miniTurntable.r),
        );
        expect(part('mini-turntable', left())).toBeNull();
    });

    it('should hide the mini turntable without another disc in hand', () => {
        const { right, part } = renderSplit(BACK);
        expect(part('mini-turntable', right())).toHaveAttribute('data-hidden', 'true');
    });

    it('should go back to the loaded disc from the mini turntable', () => {
        const handlers = handlersOf();
        const { right, part } = renderSplit(HOLDING, handlers);
        fireEvent.click(part('mini-button', right()) as Element);
        expect(handlers.onReturnToLoaded).toHaveBeenCalledTimes(1);
    });

    it('should slide the held disc back to the stack when going back', () => {
        const { right, part, rerender } = renderSplit(HOLDING);
        rerender(scene(BACK));
        expect(part('held-ghost', right())).toHaveAttribute('data-album', 'room');
        expect(part('machine', right())).toHaveAttribute('data-growing', 'true');
        act(() => vi.advanceTimersByTime(MOTION.scene.miniReturnMs));
        expect(part('held-ghost', right())).toBeNull();
    });

    it('should shrink a stand-in of the machine when the dial picks another disc', () => {
        const { right, part, rerender } = renderSplit(viewOf({ scene: 'discChange' }, PLAYING));
        rerender(scene(viewOf({ scene: 'discChange', viewAlbumId: 'room' }, PLAYING)));
        expect(part('machine-ghost', right())).toHaveAttribute('data-direction', 'shrinking');
    });
});

/*
 * W-125（T-109；設計稿 part = 'controls' 嘅 updateButton(st)）：有新版本時左屏右上版本號變成更新掣；
 * 冇新版本就照出版本號
 */
describe('SplitScene left pane update button', () => {
    const renderWith = (update: { onApply: () => void } | null) =>
        render(
            <StageContext.Provider value={fitSplitStage(876, 612)}>
                <SplitScene
                    view={viewOf()}
                    handlers={handlersOf()}
                    measure={estimateTextWidth}
                    update={update}
                />
            </StageContext.Provider>,
        );
    const leftPane = (container: HTMLElement) =>
        container.querySelectorAll('[data-part="pane"]')[2] as Element;

    it('should turn the version into the update button when an update waits', () => {
        const onApply = vi.fn();
        const { container } = renderWith({ onApply });
        const left = leftPane(container);
        expect(left.querySelector('[data-part="version"]')).toBeNull();
        fireEvent.click(left.querySelector('[data-part="update-button"]') as Element);
        expect(onApply).toHaveBeenCalledTimes(1);
    });

    it('should keep the plain version text when no update waits', () => {
        const { container } = renderWith(null);
        const left = leftPane(container);
        expect(left.querySelector('[data-part="update-button"]')).toBeNull();
        expect(left.querySelector('[data-part="version"]')).not.toBeNull();
    });
});
