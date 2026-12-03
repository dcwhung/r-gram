import { act, renderHook } from '@testing-library/react';
import type { RefObject } from 'react';
import { BAR_WAIT_MAX_MS, useBarMotion } from './useBarMotion';

/** 由測試決定幾時行完嘅 CSS 過場 */
const transition = () => {
    let finish: () => void = () => {};
    let cancel: () => void = () => {};
    const finished = new Promise<void>((resolve, reject) => {
        finish = resolve;
        cancel = () => reject(new DOMException('cancelled', 'AbortError'));
    });
    return { animation: { finished } as unknown as Animation, finish, cancel };
};

const elementWith = (animations: Animation[] | undefined) =>
    ({
        getAnimations: animations === undefined ? undefined : () => animations,
    }) as unknown as SVGPathElement;

const renderMotion = (element: SVGPathElement | null, progress = 1) => {
    const onMoving = vi.fn();
    const ref: RefObject<SVGPathElement | null> = { current: element };
    const hook = renderHook((props) => useBarMotion(ref, props.progress, onMoving), {
        initialProps: { progress },
    });
    return { ...hook, onMoving };
};

/* T-137：Preload 等進度線（CSS 過場）真係行到盡頭先淡出 */
describe('useBarMotion', () => {
    it('should report a still bar when the fill has no transition running', () => {
        expect(renderMotion(elementWith([])).onMoving).toHaveBeenLastCalledWith(false);
        // 冇 Web Animations（舊瀏覽器、jsdom）：唔等，照計時器
        expect(renderMotion(elementWith(undefined)).onMoving).toHaveBeenLastCalledWith(false);
        expect(renderMotion(null).onMoving).toHaveBeenLastCalledWith(false);
    });

    it('should report moving until the running transition has finished', async () => {
        const step = transition();
        const { onMoving } = renderMotion(elementWith([step.animation]));
        expect(onMoving).toHaveBeenLastCalledWith(true);
        await act(async () => step.finish());
        expect(onMoving).toHaveBeenLastCalledWith(false);
    });

    // 過場畀新嘅一步取代（cancel）：都當停咗，新一步會再報
    it('should treat a cancelled transition as settled', async () => {
        const step = transition();
        const { onMoving } = renderMotion(elementWith([step.animation]));
        await act(async () => step.cancel());
        expect(onMoving).toHaveBeenLastCalledWith(false);
    });

    // 過場永遠唔完（例如瀏覽器暫停咗動畫）：最多等 BAR_WAIT_MAX_MS，Preload 唔會卡住
    it('should stop waiting after the longest wait', async () => {
        vi.useFakeTimers();
        try {
            const { onMoving } = renderMotion(elementWith([transition().animation]));
            await act(() => vi.advanceTimersByTimeAsync(BAR_WAIT_MAX_MS - 1));
            expect(onMoving).toHaveBeenLastCalledWith(true);
            await act(() => vi.advanceTimersByTimeAsync(1));
            expect(onMoving).toHaveBeenLastCalledWith(false);
        } finally {
            vi.useRealTimers();
        }
    });

    it('should ignore a transition that finishes after the bar has moved on', async () => {
        const first = transition();
        const animations = [first.animation];
        const element = elementWith(animations);
        const { rerender, onMoving } = renderMotion(element, 2 / 3);
        const second = transition();
        animations.splice(0, 1, second.animation);
        rerender({ progress: 1 });
        onMoving.mockClear();
        await act(async () => first.finish());
        expect(onMoving).not.toHaveBeenCalled();
        await act(async () => second.finish());
        expect(onMoving).toHaveBeenLastCalledWith(false);
    });
});
