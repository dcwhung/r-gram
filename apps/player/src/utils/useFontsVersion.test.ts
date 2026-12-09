import { act, renderHook } from '@testing-library/react';
import { installFakeFonts, removeFakeFonts } from './testing/fakeFonts';
import { useFontsVersion, useTextMeasure } from './useFontsVersion';

describe('useFontsVersion', () => {
    afterEach(removeFakeFonts);

    it('should stay at 0 where the browser has no font loading API', () => {
        const { result } = renderHook(() => useFontsVersion());
        expect(result.current).toBe(0);
    });

    // W-017：字體載入完（第一次 ready、之後每次 loadingdone）都要重新量字
    it('should count up when the fonts are ready and every time more fonts finish loading', async () => {
        const fonts = installFakeFonts();
        const { result } = renderHook(() => useFontsVersion());
        await act(() => fonts.resolveReady());
        expect(result.current).toBe(1);
        act(() => fonts.finishLoading());
        act(() => fonts.finishLoading());
        expect(result.current).toBe(3);
    });

    it('should stop listening once unmounted', async () => {
        const fonts = installFakeFonts();
        const { result, unmount } = renderHook(() => useFontsVersion());
        unmount();
        await act(() => fonts.resolveReady());
        act(() => fonts.finishLoading());
        expect(result.current).toBe(0);
        expect(fonts.listenerCount()).toBe(0);
    });
});

// B-064 ④（W-017）：字體載入完一定要換新嘅量字函數，用佢 fit 嘅字先會用真字體重新量
describe('useTextMeasure', () => {
    // 冇 canvas 就一直用同一個估算函數（estimateTextWidth）：假一個 canvas，先會真係建新嘅量字函數
    beforeEach(() =>
        vi.stubGlobal(
            'OffscreenCanvas',
            class {
                getContext() {
                    return { font: '', measureText: () => ({ width: 0 }) };
                }
            },
        ),
    );
    afterEach(() => {
        removeFakeFonts();
        vi.unstubAllGlobals();
    });

    it('should keep the same measure function while no font has loaded', () => {
        installFakeFonts();
        const { result, rerender } = renderHook(() => useTextMeasure());
        const first = result.current;
        rerender();
        expect(result.current).toBe(first);
    });

    it('should give a new measure function every time fonts finish loading', async () => {
        const fonts = installFakeFonts();
        const { result } = renderHook(() => useTextMeasure());
        const first = result.current;
        await act(() => fonts.resolveReady());
        const afterReady = result.current;
        expect(afterReady).not.toBe(first);
        act(() => fonts.finishLoading());
        expect(result.current).not.toBe(afterReady);
    });
});
