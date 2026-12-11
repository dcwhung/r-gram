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
 * 天線、開機同機身同一下開始。
 * U-34 重驗（㩒觀看 MV 之後半秒冇反應）：第一格淨係畫模糊層（即刻開始淡入），下一格先砌機身，再等兩格先升
 */
describe('useTvRise', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should show only the veil for the first frame, then wait two frames before rising', () => {
        const clock = frames();
        const { result } = renderHook(() => useTvRise());
        expect(result.current.rise).toBe('veil');
        clock.next();
        expect(result.current.rise).toBe('waiting');
        clock.next();
        expect(result.current.rise).toBe('waiting');
        clock.next();
        expect(result.current.rise).toBe('rising');
        expect(clock.pending()).toBe(0);
    });

    // S-866：轉機時電視已經開住（換咗舞台，重新 mount）：一出就係升完，唔再由模糊層同下面開始
    it('should start risen with nothing left to step when it was already up', () => {
        const clock = frames();
        const { result } = renderHook(() => useTvRise(true));
        expect(result.current.rise).toBe('resumed');
        expect(clock.pending()).toBe(0);
    });

    it.each([0, 1, 2])(
        'should cancel the pending frame when the TV goes away after %i frames',
        (count) => {
            const clock = frames();
            const { unmount } = renderHook(() => useTvRise());
            Array.from({ length: count }).forEach(() => clock.next());
            unmount();
            expect(clock.pending()).toBe(0);
        },
    );

    it('should settle only when its own rise animation ends', () => {
        const clock = frames();
        const { result } = renderHook(() => useTvRise());
        clock.next();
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
        ['open', 'veil', 'tv tv--veil'],
        ['open', 'waiting', 'tv tv--waiting'],
        ['open', 'rising', 'tv tv--open'],
        ['open', 'risen', 'tv tv--open tv--risen'],
        ['open', 'resumed', 'tv tv--open tv--risen tv--resumed'],
        ['closing', 'resumed', 'tv tv--closing'],
        ['closing', 'veil', 'tv tv--closing'],
        ['closing', 'waiting', 'tv tv--closing'],
        ['closing', 'risen', 'tv tv--closing'],
    ] as const)('should show %s while %s as "%s"', (phase, rise, expected) => {
        expect(tvClassName(phase, rise)).toBe(expected);
    });
});
