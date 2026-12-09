import { act, renderHook } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { testMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { useHome } from './useHome';

const APOLLO = (no: string) => `https://media.example/apollo-18/${no}.m4a`;

/** 播緊 apollo-18 第 1 首（減少動態效果：冇開場，即刻出聲） */
const playingFirst = () => {
    const playback = createTestPlayback({ reduceMotion: true });
    const { result } = renderHook(() => useHome(sampleDocument(), playback.controller, testMv()));
    act(() => result.current.handlers?.onSpindle());
    return { ...playback, result };
};

/* T-140（CR-018 D162、D166）：碟面撥經 useHome 去 controller；幾時有跟 view.canSkip */
describe('useHome disc swipe', () => {
    it('should peek and skip to the next playable track (the second has no audio)', () => {
        const { result, element } = playingFirst();
        const target = result.current.handlers?.onPeekSkip?.(1) ?? null;
        expect(target).toEqual({ kind: 'track', trackId: 'apollo-18-03' });
        act(() => {
            if (target) result.current.handlers?.onSkip?.(target);
        });
        expect(result.current.playback.trackId).toBe('apollo-18-03');
        expect(element.plays.at(-1)?.src).toBe(APOLLO('03'));
    });

    it('should have no target while the disc face cannot swipe', () => {
        const { result } = playingFirst();
        act(() => result.current.handlers?.onOpenList());
        expect(result.current.view?.canSkip).toBe(false);
        expect(result.current.handlers?.onPeekSkip?.(1)).toBeNull();
        act(() => result.current.handlers?.onSkip?.({ kind: 'track', trackId: 'apollo-18-03' }));
        expect(result.current.playback.trackId).toBe('apollo-18-01');
    });
});
