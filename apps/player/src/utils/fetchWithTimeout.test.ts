import { fetchWithTimeout } from './fetchWithTimeout';

const TIMEOUT_MS = 1000;

/** 一直等，直到個 signal abort（回傳 'aborted'） */
const waitForAbort = (signal: AbortSignal) =>
    new Promise<string>((resolve) => signal.addEventListener('abort', () => resolve('aborted')));

/* A-021：有上限嘅請求（catalog 同歌詞共用） */
describe('fetchWithTimeout', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should resolve with what the request gives when it finishes in time', async () => {
        const request = vi.fn((signal: AbortSignal) => Promise.resolve(signal.aborted));
        await expect(fetchWithTimeout(request, { timeoutMs: TIMEOUT_MS })).resolves.toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('should abort the signal once the time is up', async () => {
        const result = fetchWithTimeout(waitForAbort, { timeoutMs: TIMEOUT_MS });
        await vi.advanceTimersByTimeAsync(TIMEOUT_MS);
        await expect(result).resolves.toBe('aborted');
    });

    it('should abort the signal when the outer signal aborts, then stop listening', async () => {
        const outer = new AbortController();
        const removeListener = vi.spyOn(outer.signal, 'removeEventListener');
        const result = fetchWithTimeout(waitForAbort, {
            timeoutMs: TIMEOUT_MS,
            signal: outer.signal,
        });
        outer.abort();
        await expect(result).resolves.toBe('aborted');
        expect(removeListener).toHaveBeenCalledWith('abort', expect.any(Function));
        expect(vi.getTimerCount()).toBe(0);
    });

    it('should pass on a failed request and still clear the timer', async () => {
        const failing = () => Promise.reject(new TypeError('offline'));
        await expect(fetchWithTimeout(failing, { timeoutMs: TIMEOUT_MS })).rejects.toThrow(
            'offline',
        );
        expect(vi.getTimerCount()).toBe(0);
    });
});
