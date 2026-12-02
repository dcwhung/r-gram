import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import { useDiscSliding } from './useDiscSliding';

const { discChangeMs } = MOTION.scene;

const mockReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

const renderSliding = (current = 3, open = false) =>
    renderHook(({ at, isOpen }: { at: number; isOpen: boolean }) => useDiscSliding(at, isOpen), {
        initialProps: { at: current, isOpen: open },
    });

/* T-118：碟沿弧線滑緊（轉碟、開收字母盤）嘅時候 = true，等碟停定先變返 false */
describe('useDiscSliding', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should be false when first shown', () => {
        mockReducedMotion(false);
        expect(renderSliding().result.current).toBe(false);
    });

    it('should be true from the turn until the discs have landed', () => {
        mockReducedMotion(false);
        const { result, rerender } = renderSliding(3);
        rerender({ at: 4, isOpen: true });
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(discChangeMs - 1));
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toBe(false);
    });

    it('should count again from the latest turn', () => {
        mockReducedMotion(false);
        const { result, rerender } = renderSliding(3, true);
        rerender({ at: 4, isOpen: true });
        act(() => vi.advanceTimersByTime(discChangeMs - 1));
        rerender({ at: 5, isOpen: true });
        act(() => vi.advanceTimersByTime(discChangeMs - 1));
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toBe(false);
    });

    it('should be true while the other discs slide in or out with the dial', () => {
        mockReducedMotion(false);
        const { result, rerender } = renderSliding(3, false);
        rerender({ at: 3, isOpen: true });
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(discChangeMs));
        rerender({ at: 3, isOpen: false });
        expect(result.current).toBe(true);
    });

    it('should stay false with reduced motion (the discs jump straight there)', () => {
        mockReducedMotion(true);
        const { result, rerender } = renderSliding(3);
        rerender({ at: 4, isOpen: true });
        expect(result.current).toBe(false);
    });
});
