import { act, renderHook } from '@testing-library/react';
import { fitDeskStage } from './fitDeskStage';
import { fitSplitStage } from './fitSplitStage';
import { fitPaneStage, fitStage } from './fitStage';
import { DUO_OPEN_PORTRAIT_HEIGHT } from './layouts/duoOpenPortrait';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { SQUARE_DESIGN_HEIGHT } from './layouts/square';
import { useStageFit } from './useStageFit';

const stubStandalone = (standalone: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: standalone && query === '(display-mode: standalone)',
    }));

describe('useStageFit', () => {
    beforeEach(() => {
        vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(393);
        vi.spyOn(window, 'getComputedStyle').mockReturnValue({
            paddingTop: '59px',
            paddingBottom: '34px',
        } as CSSStyleDeclaration);
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
            height: 852,
        } as DOMRect);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        document.querySelectorAll('.full-height-probe').forEach((probe) => probe.remove());
    });

    it('should not re-fit while iOS flips innerHeight in the home-screen app', () => {
        stubStandalone(true);
        const inner = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(793);
        let renders = 0;
        const { result } = renderHook(() => {
            renders += 1;
            return useStageFit();
        });
        const first = result.current;
        const rendersBefore = renders;
        act(() => {
            inner.mockReturnValue(852);
            window.dispatchEvent(new Event('resize'));
            inner.mockReturnValue(793);
            window.dispatchEvent(new Event('resize'));
        });
        expect(renders).toBe(rendersBefore);
        expect(result.current).toEqual(first);
        expect(first).toEqual(fitStage(393, 852, { top: 59, bottom: 34 }));
    });

    it('should keep following innerHeight in a browser tab', () => {
        stubStandalone(false);
        const inner = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(852);
        const { result } = renderHook(() => useStageFit());
        act(() => {
            inner.mockReturnValue(735);
            window.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toEqual(fitStage(393, 735, { top: 59, bottom: 34 }));
    });

    /* T-166a：按舞台模式揀縮放（Duo 闔上・直 1552、打開・直 1546、打開・橫 1080 × 755；其他用手機版） */
    it.each([
        ['portrait', fitStage(393, 852, { top: 59, bottom: 34 })],
        ['rotate', fitStage(393, 852, { top: 59, bottom: 34 })],
        ['split', fitSplitStage(393, 852, { top: 59, bottom: 34 })],
        ['closed', fitPaneStage(393, 852, DUO_PANE_HEIGHT, { top: 59, bottom: 34 })],
        ['openPortrait', fitPaneStage(393, 852, DUO_OPEN_PORTRAIT_HEIGHT, { top: 59, bottom: 34 })],
        // T-093a（CR-031）：HomeView 正方形舞台 1080 × 1080（設計稿 W／H）
        ['square', fitPaneStage(393, 852, SQUARE_DESIGN_HEIGHT, { top: 59, bottom: 34 })],
    ] as const)('should fit the %s stage', (mode, expected) => {
        stubStandalone(false);
        vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(852);
        const { result } = renderHook(() => useStageFit(mode));
        expect(result.current).toEqual(expected);
    });

    // CR-033 D240（T-172）：電腦機身留邊、唔延伸、唔讀安全區
    it('should fit the desktop machine body with a margin and no safe-area insets', () => {
        stubStandalone(false);
        vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(852);
        const { result } = renderHook(() => useStageFit('split', true));
        expect(result.current).toEqual(fitDeskStage(393, 852));
    });

    it('should ignore the desktop flag outside the split stage', () => {
        stubStandalone(false);
        vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(852);
        const { result } = renderHook(() => useStageFit('portrait', true));
        expect(result.current).toEqual(fitStage(393, 852, { top: 59, bottom: 34 }));
    });
});
