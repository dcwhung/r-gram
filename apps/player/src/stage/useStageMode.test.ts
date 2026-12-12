import { act, renderHook } from '@testing-library/react';
import { fitSplitStage } from './fitSplitStage';
import { useStageFit } from './useStageFit';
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
        setViewport(393, 852);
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

    /* T-166a：Duo 闔上・直、打開・直（尺寸範圍） */
    it('should move between the closed and open-portrait stages as the Duo opens', () => {
        stubPointer(true);
        setViewport(426, 612);
        const { result } = renderHook(() => useStageMode());
        expect(result.current).toBe('closed');
        act(() => {
            setViewport(612, 876);
            window.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toBe('openPortrait');
    });

    /* T-093a：HomeView 正方形畫面（範圍排喺「請打直」之前） */
    it('should move into the square stage from a phone', () => {
        stubPointer(true);
        setViewport(393, 852);
        const { result } = renderHook(() => useStageMode());
        act(() => {
            setViewport(544, 530);
            window.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toBe('square');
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

/** 主畫面 app（display-mode standalone）＋ 主要輸入（手指）；jsdom 冇 layout：probe 量到嘅全螢幕高度直接 stub */
const stubStandalone = (fullHeight: number) => {
    vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({
            matches: query === '(display-mode: standalone)' || query.includes('coarse'),
        })),
    );
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        height: fullHeight,
    } as DOMRect);
};

/*
 * B-166 ②（T-095）：揀舞台同計縮放用同一個 viewport（useStageFit 嘅 viewportKey）：主畫面 app 用全螢幕高度，
 * 唔會一個話夠闊用兩屏、另一個用矮啲嘅高度排
 */
describe('useStageMode viewport source', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        document.querySelectorAll('.full-height-probe').forEach((probe) => probe.remove());
    });

    it('should judge the width with the full-screen height that the stage fit uses', () => {
        stubStandalone(860);
        setViewport(1200, 800);
        const { result } = renderHook(() => ({ mode: useStageMode(), fit: useStageFit('split') }));
        expect(result.current.fit).toEqual(fitSplitStage(1200, 860));
        expect(result.current.mode).toBe('rotate');
    });

    it('should not move between stages while iOS flips innerHeight in the home-screen app', () => {
        stubStandalone(860);
        setViewport(1200, 860);
        const { result } = renderHook(() => useStageMode());
        const modes = [result.current];
        [800, 860, 800].forEach((height) =>
            act(() => {
                setViewport(1200, height);
                window.dispatchEvent(new Event('resize'));
                modes.push(result.current);
            }),
        );
        expect(new Set(modes)).toEqual(new Set(['rotate']));
    });
});
