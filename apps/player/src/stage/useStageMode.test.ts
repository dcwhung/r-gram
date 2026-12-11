import { act, renderHook } from '@testing-library/react';
import { useStageMode } from './useStageMode';

const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

const stubPointer = (coarse: boolean) => {
    const query = Object.assign(new EventTarget(), { matches: coarse });
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => query),
    );
    return query;
};

/* T-091a（CR-030）：跟住轉機同視窗大細揀舞台 */
describe('useStageMode', () => {
    it('should move between the portrait, split and rotate stages as the viewport changes', () => {
        stubPointer(true);
        setViewport(426, 612);
        const { result } = renderHook(() => useStageMode());
        expect(result.current).toBe('portrait');
        act(() => {
            setViewport(876, 612);
            window.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toBe('split');
        act(() => {
            setViewport(612, 426);
            window.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toBe('rotate');
    });

    it('should follow a change of the primary pointer', () => {
        const query = stubPointer(false);
        setViewport(852, 393);
        const { result } = renderHook(() => useStageMode());
        expect(result.current).toBe('split');
        act(() => {
            query.matches = true;
            query.dispatchEvent(new Event('change'));
        });
        expect(result.current).toBe('rotate');
    });
});
