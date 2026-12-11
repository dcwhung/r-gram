import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../config/motion';
import { useFavouritesSwap } from './useFavouritesSwap';

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

const renderSwap = (fadesFirst: boolean) => {
    const toggle = vi.fn();
    const hook = renderHook(() => useFavouritesSwap(fadesFirst, toggle));
    return { toggle, ...hook };
};

/*
 * T-164（CR-028；設計稿 swapAlbum）：有碟載入（播緊、暫停）而字母盤收埋時㩒 ♥：唱臂、細掣、歌名先淡出
 *（chromeFadeMs），睇唔到嗰陣先換碟；期間再㩒唔理。冇碟載入、字母盤開住、減少動態效果：即刻換
 */
describe('useFavouritesSwap', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        stubReducedMotion(false);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should fade the chrome out before swapping, and ignore presses meanwhile', () => {
        const { result, toggle } = renderSwap(true);
        act(() => result.current.press());
        expect(result.current.fading).toBe(true);
        act(() => result.current.press());
        act(() => vi.advanceTimersByTime(MOTION.scene.chromeFadeMs - 1));
        expect(toggle).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(result.current.fading).toBe(false);
    });

    it('should swap at once when nothing needs to fade first', () => {
        const { result, toggle } = renderSwap(false);
        act(() => result.current.press());
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(result.current.fading).toBe(false);
    });

    it('should swap at once with reduced motion', () => {
        stubReducedMotion(true);
        const { result, toggle } = renderSwap(true);
        act(() => result.current.press());
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(result.current.fading).toBe(false);
    });
});
