import { act, renderHook } from '@testing-library/react';
import type { AnimationEvent } from 'react';
import { tvClassName, useTvRise } from './useTvRise';

/** 手動推進嘅 animation frame（同 useSwapInstant.test 一樣） */
const frames = () => {
    const queue = new Map<number, FrameRequestCallback>();
    let lastId = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        lastId += 1;
        queue.set(lastId, callback);
        return lastId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
        queue.delete(id);
    });
    return {
        next: () =>
            act(() => {
                const due = [...queue.values()];
                queue.clear();
                due.forEach((callback) => callback(0));
            }),
        pending: () => queue.size,
    };
};

/** `.tv-motion` 收到嘅 animationend（own = 佢自己嘅，唔係由子元素冒上嚟） */
const animationEnd = (animationName: string, own = true) => {
    const element = document.createElement('div');
    return {
        animationName,
        target: own ? element : document.createElement('div'),
        currentTarget: element,
    } as unknown as AnimationEvent<HTMLDivElement>;
};

/*
 * MV 升起（U-34 S8、效能報告 T-150 §2.2）：電視喺起點（向下移咗）mount，等兩格（畫好、raster 好）先開始升；
 * 模糊層、天線、開機同一下開始
 */
describe('useTvRise', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should wait at the start position for two frames before rising', () => {
        const clock = frames();
        const { result } = renderHook(() => useTvRise());
        expect(result.current.rise).toBe('waiting');
        clock.next();
        expect(result.current.rise).toBe('waiting');
        clock.next();
        expect(result.current.rise).toBe('rising');
        expect(clock.pending()).toBe(0);
    });

    it('should cancel the waiting frame when the TV goes away first', () => {
        const clock = frames();
        const { unmount } = renderHook(() => useTvRise());
        clock.next();
        unmount();
        expect(clock.pending()).toBe(0);
    });

    it('should settle only when its own rise animation ends', () => {
        const clock = frames();
        const { result } = renderHook(() => useTvRise());
        clock.next();
        clock.next();
        act(() => result.current.onAnimationEnd(animationEnd('tv-antenna-out')));
        act(() => result.current.onAnimationEnd(animationEnd('tv-rise', false)));
        expect(result.current.rise).toBe('rising');
        act(() => result.current.onAnimationEnd(animationEnd('tv-rise')));
        expect(result.current.rise).toBe('risen');
    });
});

describe('tvClassName', () => {
    it.each([
        ['open', 'waiting', 'tv tv--waiting'],
        ['open', 'rising', 'tv tv--open'],
        ['open', 'risen', 'tv tv--open tv--risen'],
        ['closing', 'waiting', 'tv tv--closing'],
        ['closing', 'risen', 'tv tv--closing'],
    ] as const)('should show %s while %s as "%s"', (phase, rise, expected) => {
        expect(tvClassName(phase, rise)).toBe(expected);
    });
});
