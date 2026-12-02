import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import { SWAP_PHASE, useMachineSwap } from './useMachineSwap';

const { miniReturnMs } = MOTION.scene;

const mockReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

/** 手動推進嘅 animation frame（同 useSwapInstant.test 一樣） */
const frames = () => {
    const queue = new Map<number, FrameRequestCallback>();
    let lastId = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        lastId += 1;
        queue.set(lastId, callback);
        return lastId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
        queue.delete(id);
    });
    return () =>
        act(() => {
            const due = [...queue.values()];
            queue.clear();
            due.forEach((callback) => callback(0));
        });
};

const LOADED = 'komorebi';
const HELD = 'juntos';

interface Props {
    holding: boolean;
    open: boolean;
    shown: string | null;
    loaded: string | null;
}

const at = (
    holding: boolean,
    open: boolean,
    shown: string | null,
    loaded: string | null = LOADED,
): Props => ({
    holding,
    open,
    shown,
    loaded,
});

const renderSwap = (initial: Props) =>
    renderHook(
        ({ holding, open, shown, loaded }: Props) => useMachineSwap(holding, open, shown, loaded),
        { initialProps: initial },
    );

const STILL = { phase: SWAP_PHASE.STILL, closed: false, heldAlbumId: null };

/*
 * T-127（Functional Spec D142；設計稿第 22 版補一 startGoingMini()、returnToMachine()）：大唱片機 ↔ 細唱片機嘅
 * 過場互為倒轉，各 miniReturnMs（500）。去 = 縮細（shrinking）；返 = 放大（growing）；字母盤收埋返去（㩒細唱片機）
 * 先有手上隻碟滑走嘅替身。減少動態效果：即時（冇過場）
 */
describe('useMachineSwap', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mockReducedMotion(false);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should stay still when first drawn, holding or not', () => {
        expect(renderSwap(at(true, false, HELD)).result.current).toEqual({
            ...STILL,
            instant: false,
        });
    });

    it('should shrink the machine into the mini turntable for miniReturnMs when holding starts', () => {
        const { result, rerender } = renderSwap(at(false, true, LOADED));
        rerender(at(true, true, HELD));
        expect(result.current.phase).toBe(SWAP_PHASE.SHRINKING);
        act(() => vi.advanceTimersByTime(miniReturnMs - 1));
        expect(result.current.phase).toBe(SWAP_PHASE.SHRINKING);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current.phase).toBe(SWAP_PHASE.STILL);
    });

    it('should not stretch the shrink when the knob keeps turning to other discs', () => {
        const { result, rerender } = renderSwap(at(false, true, LOADED));
        rerender(at(true, true, HELD));
        act(() => vi.advanceTimersByTime(miniReturnMs / 2));
        rerender(at(true, true, 'i'));
        act(() => vi.advanceTimersByTime(miniReturnMs / 2));
        expect(result.current.phase).toBe(SWAP_PHASE.STILL);
    });

    // 㩒細唱片機（字母盤收埋）：唱片機放大返正中，手上隻碟（最後拎住嗰隻）滑返碟疊
    it('should grow the machine back and send the held disc away after the mini turntable is pressed', () => {
        const { result, rerender } = renderSwap(at(false, true, LOADED));
        rerender(at(true, true, 'i'));
        rerender(at(true, true, HELD));
        act(() => vi.advanceTimersByTime(miniReturnMs));
        rerender(at(true, false, HELD));
        rerender(at(false, false, LOADED));
        expect(result.current).toMatchObject({
            phase: SWAP_PHASE.GROWING,
            closed: true,
            heldAlbumId: HELD,
        });
        act(() => vi.advanceTimersByTime(miniReturnMs));
        expect(result.current).toMatchObject(STILL);
    });

    // A3：字母盤開住轉返載入嘅碟：唱片機部分一樣，手上隻碟自己沿碟疊滑走（冇替身）
    it('should grow the machine back without a held disc stand-in when the knob turns back', () => {
        const { result, rerender } = renderSwap(at(true, true, HELD));
        rerender(at(false, true, LOADED));
        expect(result.current).toMatchObject({
            phase: SWAP_PHASE.GROWING,
            closed: false,
            heldAlbumId: null,
        });
    });

    it('should turn round at once when the direction changes half way', () => {
        const { result, rerender } = renderSwap(at(false, true, LOADED));
        rerender(at(true, true, HELD));
        act(() => vi.advanceTimersByTime(miniReturnMs / 2));
        rerender(at(false, true, LOADED));
        expect(result.current.phase).toBe(SWAP_PHASE.GROWING);
        act(() => vi.advanceTimersByTime(miniReturnMs - 1));
        expect(result.current.phase).toBe(SWAP_PHASE.GROWING);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current.phase).toBe(SWAP_PHASE.STILL);
    });

    /*
     * 唔係去細唱片機或者返去：拎住嘅碟入機播（D85，載入嘅碟換咗）、播完放低隻碟（D99，冇碟載入）。
     * 唱片機冇縮細或者放大（設計稿：只有返去先行 returnToMachine），照舊淡入淡出
     */
    it.each([
        ['the held disc goes into the machine', at(false, false, HELD, HELD)],
        ['the loaded disc is put down', at(false, false, HELD, null)],
    ])('should not move the machine when %s', (_, after) => {
        const { result, rerender } = renderSwap(at(true, false, HELD));
        rerender(after);
        expect(result.current).toEqual({ ...STILL, instant: false });
    });

    // 替身做過場期間，轉盤同細唱片機自己即時出現／消失；完咗之後等兩格先恢復（之後嘅改動照淡入淡出）
    it('should swap the real platter and mini turntable at once until two frames after the end', () => {
        const nextFrame = frames();
        const { result, rerender } = renderSwap(at(false, true, LOADED));
        rerender(at(true, true, HELD));
        expect(result.current.instant).toBe(true);
        act(() => vi.advanceTimersByTime(miniReturnMs));
        expect(result.current).toMatchObject({ phase: SWAP_PHASE.STILL, instant: true });
        nextFrame();
        expect(result.current.instant).toBe(true);
        nextFrame();
        expect(result.current.instant).toBe(false);
    });

    it('should swap at once with reduced motion', () => {
        mockReducedMotion(true);
        const { result, rerender } = renderSwap(at(false, true, LOADED));
        rerender(at(true, true, HELD));
        expect(result.current.phase).toBe(SWAP_PHASE.STILL);
        rerender(at(false, false, LOADED));
        expect(result.current).toMatchObject(STILL);
    });
});
