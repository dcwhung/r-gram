import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../config/motion';
import { useListClosing } from './useListClosing';

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

const renderClosing = (open: boolean) => {
    const close = vi.fn();
    const hook = renderHook((props: { open: boolean }) => useListClosing(props.open, close), {
        initialProps: { open },
    });
    return { close, ...hook };
};

/*
 * T-163（CR-028 D216；設計稿第 28 版 closelist）：收弧線歌單（㩒暗位、Esc）先行收起動畫（listCloseMs），
 * 完咗先真正收；期間再收唔理。減少動態效果即刻收
 */
describe('useListClosing', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        stubReducedMotion(false);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should play the closing transition before closing, and ignore closes meanwhile', () => {
        const { result, close } = renderClosing(true);
        act(() => result.current.close());
        expect(result.current.closing).toBe(true);
        act(() => result.current.close());
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs - 1));
        expect(close).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(close).toHaveBeenCalledTimes(1);
    });

    it('should close at once with reduced motion', () => {
        stubReducedMotion(true);
        const { result, close } = renderClosing(true);
        act(() => result.current.close());
        expect(close).toHaveBeenCalledTimes(1);
        expect(result.current.closing).toBe(false);
    });

    it('should do nothing while the list is shut', () => {
        const { result, close } = renderClosing(false);
        act(() => result.current.close());
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(close).not.toHaveBeenCalled();
        expect(result.current.closing).toBe(false);
    });

    // 收緊途中歌單因為其他原因冇咗（例如歌單變咗冇歌）：唔再等，唔會遲咗先收多次
    it('should stop waiting when the list goes away on its own', () => {
        const { result, close, rerender } = renderClosing(true);
        act(() => result.current.close());
        rerender({ open: false });
        expect(result.current.closing).toBe(false);
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(close).not.toHaveBeenCalled();
    });
});
