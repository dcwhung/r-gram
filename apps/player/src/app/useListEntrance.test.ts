import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../config/motion';
import { useListEntrance } from './useListEntrance';

const OPENING_MS = MOTION.scene.listLineFanDelayMs + MOTION.scene.listLineFanMs;

/*
 * D127（設計稿第 21 版 openList() 嘅 listOpen）：弧線歌單一打開就行一次歌書式嘅打開過場（由邊度開都一樣），
 * 行完就停（之後捲動、重畫唔會再播）；減少動態效果冇
 */
describe('useListEntrance', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });
    const hook = () =>
        renderHook(({ open }) => useListEntrance(open), { initialProps: { open: false } });

    it('should play the opening while the list arrives, then stop', () => {
        const { result, rerender } = hook();
        expect(result.current).toBe(false);
        rerender({ open: true });
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(OPENING_MS - 1));
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toBe(false);
    });

    it('should play again the next time the list opens', () => {
        const { result, rerender } = hook();
        rerender({ open: true });
        act(() => vi.advanceTimersByTime(OPENING_MS));
        rerender({ open: false });
        expect(result.current).toBe(false);
        rerender({ open: true });
        expect(result.current).toBe(true);
    });

    it('should not play when motion is reduced', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { result, rerender } = hook();
        rerender({ open: true });
        expect(result.current).toBe(false);
    });
});
