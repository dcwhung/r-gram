import { act, render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { MOTION } from '../config/motion';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const { miniReturnMs, chromeFadeMs } = MOTION.scene;

const handlers = {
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
};

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const viewOf = (albumId: string, dialOpen: boolean) => {
    const stage: StageState = {
        ...INITIAL_STAGE,
        scene: dialOpen ? 'discChange' : 'home',
        viewAlbumId: albumId,
    };
    return homeView(sampleDocument(), stage, PLAYING);
};

/** 載入 apollo-18；拎住 room */
const LOADED_OPEN = viewOf('apollo-18', true);
const HOLDING_OPEN = viewOf('room', true);
const HOLDING = viewOf('room', false);
const BACK = viewOf('apollo-18', false);

const scene = (view: ReturnType<typeof viewOf>) => (
    <HomeScene view={view} handlers={handlers} measure={estimateTextWidth} />
);

const mockReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

/** a 喺 b 前面畫（喺佢下面） */
const drawnBefore = (a: Element | null, b: Element | null) =>
    Boolean(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

const swapScene = (from: ReturnType<typeof viewOf>, to: ReturnType<typeof viewOf>) => {
    const { container, rerender } = render(scene(from));
    rerender(scene(to));
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    return { container, part };
};

/*
 * T-127（Functional Spec D142；Technical Spec「CR-013 → 大唱片機與細唱片機的過場」；設計稿第 22 版補一
 * startGoingMini()、returnToMachine()）：去細唱片機 = 唱片機替身縮去右上角、手上隻碟由碟疊滑入；
 * 返去 = 完全倒轉，之後唱臂同左上歌名淡入，三粒細掣唔閃。各 miniReturnMs；減少動態效果即時
 */
describe('HomeScene big ↔ mini turntable', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mockReducedMotion(false);
    });
    afterEach(() => vi.useRealTimers());

    describe('going to the mini turntable', () => {
        it('should shrink a stand-in of the machine while the real platter and mini swap at once', () => {
            const { part } = swapScene(LOADED_OPEN, HOLDING_OPEN);
            expect(part('machine-ghost')).toHaveAttribute('data-direction', 'shrinking');
            expect(part('machine-ghost')?.querySelector('[data-part="weight"]')).not.toBeNull();
            // 設計稿 scene()：machineghost 喺碟疊上面
            expect(drawnBefore(part('stack-disc'), part('machine-ghost'))).toBe(true);
            expect(part('platter-fade')).toHaveAttribute('data-hidden', 'true');
            expect(part('platter-fade')).toHaveAttribute('data-instant', 'true');
            expect(part('mini-turntable')).toHaveAttribute('data-hidden', 'true');
            expect(part('mini-turntable')).toHaveAttribute('data-instant', 'true');
            // 手上隻碟自己由碟疊滑入（碟疊照郁），冇替身
            expect(part('held-ghost')).toBeNull();
            expect(part('machine')).toHaveAttribute('data-growing', 'false');
        });

        it('should put the real mini turntable in place once the stand-in has shrunk', () => {
            const { part } = swapScene(LOADED_OPEN, HOLDING_OPEN);
            act(() => vi.advanceTimersByTime(miniReturnMs));
            expect(part('machine-ghost')).toBeNull();
            expect(part('mini-turntable')).toHaveAttribute('data-hidden', 'false');
        });
    });

    describe('pressing the mini turntable', () => {
        // 設計稿 returnToMachine()：真嘅唱片機（轉盤、碟、壓碟連 ❚❚）由細唱片機位置放大，碟即時到位
        it('should grow the real machine back from the mini turntable and slide the held disc away', () => {
            const { part } = swapScene(HOLDING, BACK);
            const machine = part('machine') as SVGGElement;
            expect(machine).toHaveAttribute('data-growing', 'true');
            expect(machine.style.getPropertyValue('--ghost-mini')).toBe(
                'translate(772.5px, 121.6px) scale(0.1676)',
            );
            expect(part('machine-ghost')).toBeNull();
            expect(part('held-ghost')).toHaveAttribute('data-album', 'room');
            expect(part('mini-turntable')).toHaveAttribute('data-hidden', 'true');
            expect(part('platter-fade')).toHaveAttribute('data-hidden', 'false');
        });

        // B-110 ①（S-320）：碟即時到位由 DiscStack 自己話（data-instant），唔使 machineSwap.css 改碟疊嘅過場
        it('should put the discs in place at once while the machine grows back', () => {
            const { part } = swapScene(HOLDING, BACK);
            expect(part('stack-disc')).toHaveAttribute('data-instant', 'true');
            act(() => vi.advanceTimersByTime(miniReturnMs));
            expect(part('stack-disc')).toHaveAttribute('data-instant', 'false');
        });

        it('should fade the tonearm and the song in only after the machine is back', () => {
            const { part } = swapScene(HOLDING, BACK);
            expect(part('chrome-arm')).toHaveAttribute('data-hidden', 'true');
            expect(part('song-fade')).toHaveAttribute('data-hidden', 'true');
            act(() => vi.advanceTimersByTime(miniReturnMs));
            expect(part('held-ghost')).toBeNull();
            expect(part('machine')).toHaveAttribute('data-growing', 'false');
            expect(part('chrome-arm')).toHaveAttribute('data-hidden', 'false');
            expect(part('song-fade')).toHaveAttribute('data-hidden', 'false');
        });

        // A2：三粒細掣本身已經喺度：唔閃、唔重新淡入
        it('should keep the small buttons steady all the way', () => {
            const { part } = swapScene(HOLDING, BACK);
            expect(part('chrome-buttons')).toHaveAttribute('data-hidden', 'false');
            act(() => vi.advanceTimersByTime(miniReturnMs / 2));
            expect(part('chrome-buttons')).toHaveAttribute('data-hidden', 'false');
            act(() => vi.advanceTimersByTime(miniReturnMs / 2 + chromeFadeMs));
            expect(part('chrome-buttons')).toHaveAttribute('data-hidden', 'false');
        });

        // 碟即時到位：唱片壓碟即刻喺碟面（唔使等滑動嘅後備計時，T-118）
        it('should keep the record weight on the disc while the machine grows', () => {
            const { part } = swapScene(HOLDING, BACK);
            expect(part('spindle-under')).toBeNull();
        });
    });

    // A3：字母盤開住轉返載入嘅碟：唱片機部分一樣；手上隻碟自己沿碟疊滑走；唱臂、細掣、歌名照淡出
    it('should grow the machine back without hiding the open stack when the knob turns back', () => {
        const { part } = swapScene(HOLDING_OPEN, LOADED_OPEN);
        expect(part('machine-ghost')).toHaveAttribute('data-direction', 'growing');
        // 替身喺散開嘅碟疊下面放大（完咗碟疊唔會跳）
        expect(drawnBefore(part('machine-ghost'), part('stack-disc'))).toBe(true);
        expect(part('held-ghost')).toBeNull();
        expect(part('machine')).toHaveAttribute('data-growing', 'false');
        expect(part('platter-fade')).toHaveAttribute('data-hidden', 'true');
        act(() => vi.advanceTimersByTime(miniReturnMs));
        expect(part('platter-fade')).toHaveAttribute('data-hidden', 'false');
        expect(part('chrome-arm')).toHaveAttribute('data-hidden', 'true');
        expect(part('chrome-buttons')).toHaveAttribute('data-hidden', 'true');
    });

    it('should swap at once with reduced motion', () => {
        mockReducedMotion(true);
        const going = swapScene(LOADED_OPEN, HOLDING_OPEN);
        expect(going.part('machine-ghost')).toBeNull();
        expect(going.part('mini-turntable')).toHaveAttribute('data-hidden', 'false');
        const back = swapScene(HOLDING, BACK);
        expect(back.part('machine-ghost')).toBeNull();
        expect(back.part('held-ghost')).toBeNull();
        expect(back.part('machine')).toHaveAttribute('data-growing', 'false');
        expect(back.part('platter-fade')).toHaveAttribute('data-hidden', 'false');
        expect(back.part('chrome-arm')).toHaveAttribute('data-hidden', 'false');
    });
});
