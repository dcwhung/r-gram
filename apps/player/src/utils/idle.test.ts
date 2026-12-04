import { IDLE_FALLBACK_MS, IDLE_TIMEOUT_MS } from '../config/limits';
import { onIdle, onIdleEach } from './idle';

describe('onIdle', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should run the callback when the browser is idle', () => {
        const cancelIdle = vi.fn();
        let idle: (() => void) | undefined;
        const request = vi.fn((callback: () => void) => {
            idle = callback;
            return 7;
        });
        vi.stubGlobal('requestIdleCallback', request);
        vi.stubGlobal('cancelIdleCallback', cancelIdle);
        const callback = vi.fn();
        const cancel = onIdle(callback);
        expect(request).toHaveBeenCalledWith(expect.any(Function), { timeout: IDLE_TIMEOUT_MS });
        idle?.();
        expect(callback).toHaveBeenCalledTimes(1);
        cancel();
        expect(cancelIdle).toHaveBeenCalledWith(7);
    });

    // Safari 冇 requestIdleCallback：遲少少先做
    it('should fall back to a short delay without requestIdleCallback', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        const callback = vi.fn();
        onIdle(callback);
        vi.advanceTimersByTime(IDLE_FALLBACK_MS - 1);
        expect(callback).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should not run the delayed callback after it was cancelled', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        const callback = vi.fn();
        onIdle(callback)();
        vi.advanceTimersByTime(IDLE_FALLBACK_MS);
        expect(callback).not.toHaveBeenCalled();
    });
});

/* T-150：一個大工作拆開，每件一個空檔（唔好一次過塞爆一個 idle callback，變成 > 2 秒嘅 long task） */
describe('onIdleEach', () => {
    let idles: (() => void)[];
    const cancelIdle = vi.fn();
    beforeEach(() => {
        idles = [];
        cancelIdle.mockClear();
        vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
            idles.push(callback);
            return idles.length;
        });
        vi.stubGlobal('cancelIdleCallback', cancelIdle);
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('should run one item per idle callback, in order', () => {
        const run = vi.fn();
        onIdleEach(['a', 'b', 'c'], run);
        expect(run).not.toHaveBeenCalled();
        idles[0]?.();
        expect(run.mock.calls).toEqual([['a']]);
        idles[1]?.();
        expect(run.mock.calls).toEqual([['a'], ['b']]);
        idles[2]?.();
        expect(run.mock.calls).toEqual([['a'], ['b'], ['c']]);
        expect(idles).toHaveLength(3);
    });

    it('should stop asking for idle time after the last item', () => {
        onIdleEach(['a'], vi.fn());
        idles[0]?.();
        expect(idles).toHaveLength(1);
    });

    it('should not ask for idle time when there is nothing to do', () => {
        onIdleEach([], vi.fn());
        expect(idles).toHaveLength(0);
    });

    it('should not run the rest once cancelled', () => {
        const run = vi.fn();
        const cancel = onIdleEach(['a', 'b'], run);
        idles[0]?.();
        cancel();
        expect(cancelIdle).toHaveBeenLastCalledWith(2);
        idles[1]?.();
        expect(run.mock.calls).toEqual([['a']]);
    });

    // Safari：第一件照等 IDLE_FALLBACK_MS，之後每件只讓一讓（唔係每件再等 1.5 秒）
    it('should wait once and then only yield between items without requestIdleCallback', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        const run = vi.fn();
        onIdleEach(['a', 'b', 'c'], run);
        vi.advanceTimersByTime(IDLE_FALLBACK_MS - 1);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(run.mock.calls).toEqual([['a']]);
        expect(vi.getTimerCount()).toBe(1);
        vi.advanceTimersToNextTimer();
        expect(run.mock.calls).toEqual([['a'], ['b']]);
        vi.advanceTimersToNextTimer();
        expect(run.mock.calls).toEqual([['a'], ['b'], ['c']]);
    });

    // W-090：餘下嗰啲唔可以每件再等 IDLE_FALLBACK_MS；喺一次 fallback 等待之內就要做晒
    it('should run the remaining items well within one more fallback wait', () => {
        vi.useFakeTimers();
        vi.stubGlobal('requestIdleCallback', undefined);
        const run = vi.fn();
        onIdleEach(['a', 'b', 'c'], run);
        vi.advanceTimersByTime(IDLE_FALLBACK_MS);
        expect(run.mock.calls).toEqual([['a']]);
        vi.advanceTimersByTime(IDLE_FALLBACK_MS - 1);
        expect(run.mock.calls).toEqual([['a'], ['b'], ['c']]);
        expect(vi.getTimerCount()).toBe(0);
    });
});
