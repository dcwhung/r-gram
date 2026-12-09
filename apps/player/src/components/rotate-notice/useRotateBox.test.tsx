import { act, renderHook } from '@testing-library/react';
import { useRotateBox } from './useRotateBox';

describe('useRotateBox', () => {
    it('should fall back to the window size when nothing can be measured', () => {
        const { result } = renderHook(() => useRotateBox());
        expect(result.current.box.screen).toEqual({
            width: window.innerWidth,
            height: window.innerHeight,
        });
        expect(result.current.box.safe).toEqual({
            x: 0,
            y: 0,
            width: window.innerWidth,
            height: window.innerHeight,
        });
    });

    // W-099：打橫左右對調時 ResizeObserver 唔會觸發，要聽 resize／orientationchange
    it.each(['resize', 'orientationchange'])('should measure again on %s', (type) => {
        const { result } = renderHook(() => useRotateBox());
        const before = result.current.box;
        const original = window.innerWidth;
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: original + 100 });
        act(() => {
            window.dispatchEvent(new Event(type));
        });
        expect(result.current.box).not.toBe(before);
        expect(result.current.box.screen.width).toBe(original + 100);
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: original });
    });
});
