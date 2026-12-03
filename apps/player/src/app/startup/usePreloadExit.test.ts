import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import { usePreloadExit } from './usePreloadExit';

const { preloadStepMs, preloadHoldMs, flagFadeMs } = MOTION.scene;

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

const renderExit = (initial: { ready: boolean; barMoving: boolean }) => {
    const onLeave = vi.fn();
    const hook = renderHook((props) => usePreloadExit(props.ready, props.barMoving, onLeave), {
        initialProps: initial,
    });
    return { ...hook, onLeave };
};

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/*
 * Functional Spec US-001「成塊旗淡出，露出主頁」；T-137（用戶 2026-12-03）：進度線要見到行到盡頭先淡出。
 * 時間線照 T-114：最後一步 + 停一停 → 淡出；進度線（CSS 過場）慢過計時器就等佢行完再停一停
 */
describe('usePreloadExit', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        stubReducedMotion(false);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should keep the T-114 timeline when the bar has already reached the end', async () => {
        const { result, onLeave } = renderExit({ ready: true, barMoving: false });
        await advance(preloadStepMs + preloadHoldMs - 1);
        expect(result.current).toBe('shown');
        await advance(1);
        expect(onLeave).toHaveBeenCalledTimes(1);
        expect(result.current).toBe('leaving');
        await advance(flagFadeMs);
        expect(result.current).toBe('gone');
    });

    it('should wait for a lagging bar to reach the end, then hold before fading', async () => {
        const { result, rerender, onLeave } = renderExit({ ready: true, barMoving: true });
        const lag = 400;
        await advance(preloadStepMs + preloadHoldMs + lag);
        expect(onLeave).not.toHaveBeenCalled();
        expect(result.current).toBe('shown');
        rerender({ ready: true, barMoving: false });
        await advance(preloadHoldMs - 1);
        expect(result.current).toBe('shown');
        await advance(1);
        expect(onLeave).toHaveBeenCalledTimes(1);
        expect(result.current).toBe('leaving');
    });

    it('should not leave before everything is loaded', async () => {
        const { result, onLeave } = renderExit({ ready: false, barMoving: false });
        await advance(preloadStepMs + preloadHoldMs + flagFadeMs);
        expect(onLeave).not.toHaveBeenCalled();
        expect(result.current).toBe('shown');
    });

    // 減少動態效果：冇過場，即時離開（0 毫秒計時器）
    it('should leave at once with reduced motion', async () => {
        stubReducedMotion(true);
        const { result, onLeave } = renderExit({ ready: true, barMoving: false });
        await advance(1);
        await advance(1);
        await advance(1);
        expect(onLeave).toHaveBeenCalledTimes(1);
        expect(result.current).toBe('gone');
    });
});
