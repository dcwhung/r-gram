import { act, renderHook } from '@testing-library/react';
import { usePulse } from './usePulse';

const PULSE_MS = 300;

const renderPulse = (initial: number, startsOn?: (value: number) => boolean) =>
    renderHook(({ trigger }) => usePulse(trigger, PULSE_MS, startsOn), {
        initialProps: { trigger: initial },
    });

/* A-010：變咗之後 ms 內係 true（共用 hook） */
describe('usePulse', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should stay false on the first render', () => {
        expect(renderPulse(1).result.current).toBe(false);
    });

    it('should be true from the render of the change until ms later', () => {
        const { result, rerender } = renderPulse(1);
        rerender({ trigger: 2 });
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(PULSE_MS - 1));
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toBe(false);
    });

    it('should count again from the latest change', () => {
        const { result, rerender } = renderPulse(1);
        rerender({ trigger: 2 });
        act(() => vi.advanceTimersByTime(PULSE_MS - 1));
        rerender({ trigger: 3 });
        act(() => vi.advanceTimersByTime(PULSE_MS - 1));
        expect(result.current).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toBe(false);
    });

    it('should not pulse when startsOn turns the change down', () => {
        const { result, rerender } = renderPulse(1, (value) => value > 1);
        rerender({ trigger: 0 });
        expect(result.current).toBe(false);
        rerender({ trigger: 2 });
        expect(result.current).toBe(true);
    });
});
