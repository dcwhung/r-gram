import { act, fireEvent, render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import type { SkipStep, SkipTarget } from '../playback/skipTarget';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const NEXT: SkipTarget = { kind: 'track', trackId: 'apollo-18-03' };
const RESTART: SkipTarget = { kind: 'restart' };
/** 放手之後行埋、淡走（再多一格） */
const SETTLE_MS = MOTION.scene.skipSettleMs + MOTION.scene.skipFadeMs + 50;
const FRAME_MS = 16;

const handlersOf = (peek: (step: SkipStep) => SkipTarget | null) => ({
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
    onPeekSkip: vi.fn(peek),
    onSkip: vi.fn(),
});
const peekBoth = (step: SkipStep) => (step === 1 ? NEXT : RESTART);

const playing: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};
const viewOf = (playback: PlaybackState = playing, stage: Partial<StageState> = {}) =>
    homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );

const renderScene = (
    peek: (step: SkipStep) => SkipTarget | null = peekBoth,
    playback?: PlaybackState,
) => {
    const handlers = handlersOf(peek);
    const view = render(
        <HomeScene view={viewOf(playback)} handlers={handlers} measure={estimateTextWidth} />,
    );
    const face = () => view.container.querySelector<SVGPathElement>('[data-part="disc-face"]');
    const preview = () => view.container.querySelector('[data-part="skip-preview"]');
    return { ...view, handlers, face, preview };
};

/** 由 y 1000 撥 dy（負 = 向上），中間行幾格，再放手（click 跟住來：真瀏覽器放手之後會出 click） */
const swipe = (face: Element, dy: number, { ms = 400, end = 'up' } = {}) => {
    fireEvent.pointerDown(face, { pointerId: 1, clientY: 1000 });
    const steps = 4;
    for (let step = 1; step <= steps; step += 1) {
        act(() => vi.advanceTimersByTime(ms / steps));
        fireEvent.pointerMove(face, { pointerId: 1, clientY: 1000 + (dy * step) / steps });
    }
    if (end === 'cancel') fireEvent.pointerCancel(face, { pointerId: 1, clientY: 1000 + dy });
    else fireEvent.pointerUp(face, { pointerId: 1, clientY: 1000 + dy });
    fireEvent.click(face);
};
const settle = () => act(() => vi.advanceTimersByTime(SETTLE_MS));

/* T-140（CR-018 D162–D165；設計稿第 24 版「上下首」） */
describe('HomeScene disc swipe', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    // A3：郁唔夠 10 px 放手 = 輕㩒，照舊開弧線歌單
    it('should open the list on a tap that moves less than startPx', () => {
        const { face, handlers } = renderScene();
        swipe(face()!, -9, { ms: 100 });
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        expect(handlers.onPeekSkip).not.toHaveBeenCalled();
    });

    it('should neither open the list nor skip after a short slow swipe', () => {
        const { face, handlers } = renderScene();
        swipe(face()!, -11, { ms: 1000 });
        settle();
        expect(handlers.onOpenList).not.toHaveBeenCalled();
        expect(handlers.onSkip).not.toHaveBeenCalled();
    });

    // A4、A7、A9：向上撥 = 下一首；撥緊有預覽；放手行埋、淡走先換
    it('should preview and then skip to the next track on a swipe up past distancePx', () => {
        const { face, preview, handlers } = renderScene();
        fireEvent.pointerDown(face()!, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(face()!, { pointerId: 1, clientY: 960 });
        expect(handlers.onPeekSkip).toHaveBeenLastCalledWith(1);
        expect(preview()).not.toBeNull();
        fireEvent.pointerMove(face()!, { pointerId: 1, clientY: 930 });
        fireEvent.pointerUp(face()!, { pointerId: 1, clientY: 930 });
        expect(handlers.onSkip).not.toHaveBeenCalled();
        settle();
        expect(handlers.onSkip).toHaveBeenCalledWith(NEXT);
        expect(preview()).toBeNull();
    });

    it('should skip on a fast flick of 30 px in 40 ms', () => {
        const { face, handlers } = renderScene();
        swipe(face()!, -30, { ms: 40 });
        settle();
        expect(handlers.onSkip).toHaveBeenCalledWith(NEXT);
        expect(handlers.onOpenList).not.toHaveBeenCalled();
    });

    it('should spring back without skipping when the pointer is cancelled', () => {
        const { face, preview, handlers } = renderScene();
        swipe(face()!, -80, { end: 'cancel' });
        settle();
        expect(handlers.onSkip).not.toHaveBeenCalled();
        expect(preview()).toBeNull();
    });

    // A4：向下撥 = 上一首／重頭播起；方向反轉先重新計目標
    it('should aim again when the direction turns', () => {
        const { face, handlers } = renderScene();
        fireEvent.pointerDown(face()!, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(face()!, { pointerId: 1, clientY: 980 });
        fireEvent.pointerMove(face()!, { pointerId: 1, clientY: 970 });
        fireEvent.pointerMove(face()!, { pointerId: 1, clientY: 1070 });
        expect(handlers.onPeekSkip.mock.calls).toEqual([[1], [-1]]);
        fireEvent.pointerUp(face()!, { pointerId: 1, clientY: 1070 });
        settle();
        expect(handlers.onSkip).toHaveBeenCalledWith(RESTART);
    });

    // A6（D164）：冇下一首 = 無反應：冇預覽、唔換、之後嘅 click 都唔開歌單
    it('should do nothing at all when there is no next track', () => {
        const { face, preview, handlers } = renderScene(() => null);
        fireEvent.pointerDown(face()!, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(face()!, { pointerId: 1, clientY: 920 });
        expect(preview()).toBeNull();
        fireEvent.pointerUp(face()!, { pointerId: 1, clientY: 920 });
        fireEvent.click(face()!);
        settle();
        expect(handlers.onSkip).not.toHaveBeenCalled();
        expect(handlers.onOpenList).not.toHaveBeenCalled();
    });

    // A11：減少動態效果：放手即時換
    it('should skip at once on release with reduced motion', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { face, handlers } = renderScene();
        swipe(face()!, -70);
        expect(handlers.onSkip).toHaveBeenCalledWith(NEXT);
    });

    // A9：換歌之後唱針輕輕升起再放低
    it('should lift the needle briefly after a skip while playing', () => {
        const { face, container } = renderScene();
        const lift = () =>
            container.querySelector<SVGGElement>('[data-part="arm-lift"]')?.style.transform;
        swipe(face()!, -70);
        settle();
        expect(lift()).not.toBe('scale(1)');
        act(() => vi.advanceTimersByTime(MOTION.scene.skipNeedleLiftMs + FRAME_MS));
        expect(lift()).toBe('scale(1)');
    });
});

/*
 * review W-087：快撥第一下 move 已經過門檻，跟住即刻放手：pointermove 同 pointerup 之間 React 未必 render。
 * 用真 DOM 事件（唔包 act），兩個事件之間冇 render，都要換；輕㩒照舊開歌單
 */
describe('HomeScene disc swipe without a render before release', () => {
    const pointer = (type: string, clientY: number) =>
        Object.assign(new MouseEvent(type, { bubbles: true, clientY, button: 0 }), {
            pointerId: 7,
        });
    const reduced = () =>
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
    afterEach(() => vi.unstubAllGlobals());

    it('should still skip when the pointer is released before React renders the aim', () => {
        reduced();
        const { face, handlers } = renderScene();
        const target = face()!;
        target.dispatchEvent(pointer('pointerdown', 1000));
        target.dispatchEvent(pointer('pointermove', 930));
        target.dispatchEvent(pointer('pointerup', 930));
        act(() => {});
        expect(handlers.onPeekSkip).toHaveBeenCalledTimes(1);
        expect(handlers.onSkip).toHaveBeenCalledWith(NEXT);
        expect(handlers.onOpenList).not.toHaveBeenCalled();
    });

    it('should still open the list on a tap made of raw DOM events', () => {
        reduced();
        const { face, handlers } = renderScene();
        const target = face()!;
        target.dispatchEvent(pointer('pointerdown', 1000));
        target.dispatchEvent(pointer('pointerup', 1004));
        target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        act(() => {});
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        expect(handlers.onSkip).not.toHaveBeenCalled();
    });
});

// S-350 U5（D165）：減少動態效果：換咗歌之後唱針唔升起
describe('HomeScene disc swipe with reduced motion', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should not lift the needle after a skip', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { face, container, handlers } = renderScene();
        swipe(face()!, -70);
        expect(handlers.onSkip).toHaveBeenCalledWith(NEXT);
        const lift = container.querySelector<SVGGElement>('[data-part="arm-lift"]');
        expect(lift?.style.transform).toBe('scale(1)');
    });
});

/* A10（D165）：鍵盤後備：focus 喺碟面時 ↑ = 上一首／重頭播起、↓ = 下一首；Enter／Space 照開歌單 */
describe('HomeScene disc face keyboard', () => {
    it('should skip with the arrow keys and still open the list with Enter', () => {
        const { face, handlers } = renderScene();
        fireEvent.keyDown(face()!, { key: 'ArrowDown' });
        expect(handlers.onPeekSkip).toHaveBeenLastCalledWith(1);
        expect(handlers.onSkip).toHaveBeenLastCalledWith(NEXT);
        fireEvent.keyDown(face()!, { key: 'ArrowUp' });
        expect(handlers.onSkip).toHaveBeenLastCalledWith(RESTART);
        fireEvent.keyDown(face()!, { key: 'Enter' });
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
    });

    it('should do nothing on ArrowDown when there is no next track', () => {
        const { face, handlers } = renderScene(() => null);
        fireEvent.keyDown(face()!, { key: 'ArrowDown' });
        expect(handlers.onSkip).not.toHaveBeenCalled();
    });

    it('should announce the arrow keys only while the disc face swipes', () => {
        const { face } = renderScene();
        expect(face()).toHaveAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown');
        expect(face()).toHaveAttribute('aria-description', '上一首：向上鍵；下一首：向下鍵');
        const idle = renderScene(peekBoth, IDLE_PLAYBACK);
        const idleFace = idle.container.querySelector('[data-part="disc-face"]');
        expect(idleFace).not.toHaveAttribute('aria-keyshortcuts');
        expect(idleFace).not.toHaveAttribute('aria-description');
        fireEvent.keyDown(idleFace!, { key: 'ArrowDown' });
        expect(idle.handlers.onPeekSkip).not.toHaveBeenCalled();
    });
});
