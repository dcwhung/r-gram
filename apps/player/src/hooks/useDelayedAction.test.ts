import { act, renderHook } from '@testing-library/react';
import { useDelayedAction } from './useDelayedAction';

const DELAY_MS = 240;

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

const renderDelayed = () => renderHook(() => useDelayedAction(DELAY_MS));

/* A-010：先行過場，完咗先做（共用 hook） */
describe('useDelayedAction', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        stubReducedMotion(false);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should run the action once the delay has passed, and be pending meanwhile', () => {
        const action = vi.fn();
        const { result } = renderDelayed();
        act(() => result.current.run(action));
        expect(result.current.pending).toBe(true);
        act(() => vi.advanceTimersByTime(DELAY_MS - 1));
        expect(action).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(action).toHaveBeenCalledTimes(1);
        expect(result.current.pending).toBe(false);
    });

    it('should ignore another run while pending', () => {
        const first = vi.fn();
        const second = vi.fn();
        const { result } = renderDelayed();
        act(() => result.current.run(first));
        act(() => result.current.run(second, false));
        act(() => vi.advanceTimersByTime(DELAY_MS));
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).not.toHaveBeenCalled();
    });

    it('should run straight away when told not to wait', () => {
        const action = vi.fn();
        const { result } = renderDelayed();
        act(() => result.current.run(action, false));
        expect(action).toHaveBeenCalledTimes(1);
        expect(result.current.pending).toBe(false);
    });

    it('should run straight away when reduced motion is preferred', () => {
        stubReducedMotion(true);
        const action = vi.fn();
        const { result } = renderDelayed();
        act(() => result.current.run(action));
        expect(action).toHaveBeenCalledTimes(1);
        expect(result.current.pending).toBe(false);
    });

    it('should drop the action when cancelled or unmounted', () => {
        const cancelled = vi.fn();
        const unmounted = vi.fn();
        const { result, unmount } = renderDelayed();
        act(() => result.current.run(cancelled));
        act(() => result.current.cancel());
        expect(result.current.pending).toBe(false);
        act(() => result.current.run(unmounted));
        unmount();
        act(() => vi.advanceTimersByTime(DELAY_MS));
        expect(cancelled).not.toHaveBeenCalled();
        expect(unmounted).not.toHaveBeenCalled();
    });
});
