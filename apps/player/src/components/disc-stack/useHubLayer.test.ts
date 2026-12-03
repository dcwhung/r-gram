import { act, renderHook } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import { useHubLayer } from './useHubLayer';

const { discChangeMs, chromeFadeMs, discLandSlackMs } = MOTION.scene;
/** 碟滑幾耐（discStack.css：位置 discChange、淡入淡出 chromeFade，取長嗰個） */
const SLIDE_MS = Math.max(discChangeMs, chromeFadeMs);

const mockReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

const renderLayer = (current = 3, open = false) =>
    renderHook(({ at, isOpen }: { at: number; isOpen: boolean }) => useHubLayer(at, isOpen), {
        initialProps: { at: current, isOpen: open },
    });

/*
 * T-119（Functional Spec D125；設計稿第 21 版 discs() 嘅 clampLayer 同互動格嘅 follower）：
 * 字母盤開住時唱片壓碟淡出（chromeFade），淡出完先放落所有碟下面；收起即刻返上碟面再淡入。
 * T-118：新嘅碟滑去轉盤嘅時候壓碟喺所有碟下面，等碟真係停定（transitionend，S-299）先返上面
 */
describe('useHubLayer', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mockReducedMotion(false);
    });
    afterEach(() => vi.useRealTimers());

    it('should sit on the disc, shown, when first drawn', () => {
        expect(renderLayer().result.current).toMatchObject({
            faded: false,
            under: false,
            sliding: false,
        });
    });

    it('should fade out on the disc as the dial opens, then go under every disc', () => {
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 3, isOpen: true });
        expect(result.current).toMatchObject({ faded: true, under: false, sliding: false });
        act(() => vi.advanceTimersByTime(chromeFadeMs - 1));
        expect(result.current.under).toBe(false);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toMatchObject({ faded: true, under: true });
    });

    it('should come back on the disc at once and fade in when the dial closes', () => {
        const { result, rerender } = renderLayer(3, true);
        act(() => vi.advanceTimersByTime(chromeFadeMs));
        rerender({ at: 3, isOpen: false });
        expect(result.current).toMatchObject({ faded: false, under: false, sliding: false });
    });

    it('should not go under when the dial closes before the fade ends', () => {
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 3, isOpen: true });
        act(() => vi.advanceTimersByTime(chromeFadeMs / 2));
        rerender({ at: 3, isOpen: false });
        act(() => vi.advanceTimersByTime(chromeFadeMs));
        expect(result.current.under).toBe(false);
    });

    it('should stay under the discs while a new disc slides onto the platter', () => {
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 4, isOpen: false });
        expect(result.current).toMatchObject({ faded: false, under: true, sliding: true });
    });

    // S-299：碟嘅 CSS 過場遲咗開始；淨係計時會喺碟停定之前幾個 frame 返上面
    it('should wait for the disc to land rather than the slide time alone', () => {
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 4, isOpen: false });
        act(() => vi.advanceTimersByTime(SLIDE_MS));
        expect(result.current.sliding).toBe(true);
        act(() => result.current.onLanded());
        expect(result.current).toMatchObject({ under: false, sliding: false });
    });

    it('should give up waiting a little after the slide time when no landing is heard', () => {
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 4, isOpen: false });
        act(() => vi.advanceTimersByTime(SLIDE_MS + discLandSlackMs - 1));
        expect(result.current.sliding).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toMatchObject({ under: false, sliding: false });
    });

    it('should count again from the latest turn', () => {
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 4, isOpen: false });
        act(() => vi.advanceTimersByTime(SLIDE_MS));
        rerender({ at: 5, isOpen: false });
        act(() => vi.advanceTimersByTime(SLIDE_MS + discLandSlackMs - 1));
        expect(result.current.sliding).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current.sliding).toBe(false);
    });

    it('should stay under while the dial is open even after the turned disc lands', () => {
        const { result, rerender } = renderLayer(3, true);
        rerender({ at: 4, isOpen: true });
        act(() => result.current.onLanded());
        expect(result.current).toMatchObject({ faded: true, under: true, sliding: false });
    });

    it('should ignore a landing when nothing is sliding', () => {
        const { result } = renderLayer();
        act(() => result.current.onLanded());
        expect(result.current).toMatchObject({ under: false, sliding: false });
    });

    it('should fade and go under at once, with no slide, when motion is reduced', () => {
        mockReducedMotion(true);
        const { result, rerender } = renderLayer(3, false);
        rerender({ at: 3, isOpen: true });
        expect(result.current).toMatchObject({ faded: true, under: true });
        rerender({ at: 3, isOpen: false });
        rerender({ at: 4, isOpen: false });
        expect(result.current).toMatchObject({ faded: false, under: false, sliding: false });
    });

    /*
     * W-081：擰緊時碟疊冇過場（跟手指）；鬆手先沿弧線吸附（一次過場）。鬆手 = 碟再滑緊：
     * 等嗰次過場停定（transitionend），聽唔到（例如鬆手啱啱喺格上面，冇過場）就由後備計時收尾
     */
    describe('after a live turn snaps', () => {
        it('should slide again until the snapped disc lands', () => {
            const { result } = renderLayer(3, false);
            act(() => result.current.onSnap());
            expect(result.current.sliding).toBe(true);
            act(() => result.current.onLanded());
            expect(result.current.sliding).toBe(false);
        });

        it('should still land through the fallback when the snap makes no transition', () => {
            const { result } = renderLayer(3, false);
            act(() => result.current.onSnap());
            act(() => vi.advanceTimersByTime(SLIDE_MS + discLandSlackMs - 1));
            expect(result.current.sliding).toBe(true);
            act(() => vi.advanceTimersByTime(1));
            expect(result.current.sliding).toBe(false);
        });

        it('should not slide on a snap when motion is reduced', () => {
            mockReducedMotion(true);
            const { result } = renderLayer(3, false);
            act(() => result.current.onSnap());
            expect(result.current.sliding).toBe(false);
        });
    });
});
