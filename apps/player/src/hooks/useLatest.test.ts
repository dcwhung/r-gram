import { renderHook } from '@testing-library/react';
import { useLatest, useStable } from './useLatest';

/* A-010：最新嘅值同穩定 callback（共用 hook） */
describe('useLatest', () => {
    it('should read the value of the latest render', () => {
        const { result, rerender } = renderHook(({ value }) => useLatest(value), {
            initialProps: { value: 1 },
        });
        const ref = result.current;
        rerender({ value: 2 });
        expect(result.current).toBe(ref);
        expect(ref.current).toBe(2);
    });
});

describe('useStable', () => {
    it('should keep the same function across renders and call the latest callback', () => {
        const first = vi.fn();
        const second = vi.fn();
        const { result, rerender } = renderHook(({ callback }) => useStable(callback), {
            initialProps: { callback: first },
        });
        const stable = result.current;
        rerender({ callback: second });
        expect(result.current).toBe(stable);
        stable('a', 1);
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledWith('a', 1);
    });
});
