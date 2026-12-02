import { act, renderHook } from '@testing-library/react';
import { createRef } from 'react';
import { MOTION } from '../config/motion';
import { useListOpener } from './useListOpener';

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

interface OpenerProps {
    hasColumn: boolean;
    onOpenList: () => void;
}

const renderOpener = (hasColumn: boolean) => {
    const onOpenList = vi.fn();
    const spindleRef = createRef<SVGGElement>();
    const hook = renderHook((props: OpenerProps) => useListOpener(spindleRef, props), {
        initialProps: { hasColumn, onOpenList },
    });
    const press = () => act(() => hook.result.current.openList());
    return { onOpenList, press, ...hook };
};

/*
 * D127（設計稿第 21 版 openList()）：㩒碟面：歌單欄開住（未揀歌、拎住另一隻碟）就先收起（columnCollapseMs），
 * 收埋先開弧線歌單；冇歌單欄（呢隻碟播緊）即刻開；減少動態效果即刻開
 */
describe('useListOpener opening the arc list', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        stubReducedMotion(false);
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should collapse the track column first and open the list once it is folded away', () => {
        const { onOpenList, press, result } = renderOpener(true);
        press();
        expect(result.current.collapsing).toBe(true);
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs - 1));
        expect(onOpenList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(onOpenList).toHaveBeenCalledTimes(1);
        expect(result.current.collapsing).toBe(false);
    });

    it('should open straight away when there is no column', () => {
        const { onOpenList, press, result } = renderOpener(false);
        press();
        expect(onOpenList).toHaveBeenCalledTimes(1);
        expect(result.current.collapsing).toBe(false);
    });

    it('should open straight away when motion is reduced', () => {
        stubReducedMotion(true);
        const { onOpenList, press, result } = renderOpener(true);
        press();
        expect(onOpenList).toHaveBeenCalledTimes(1);
        expect(result.current.collapsing).toBe(false);
    });

    it('should ignore more presses while the column collapses', () => {
        const { onOpenList, press } = renderOpener(true);
        press();
        press();
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs));
        expect(onOpenList).toHaveBeenCalledTimes(1);
    });

    // 收埋嗰陣用最新嘅 handler（佢睇最新嘅狀態，例如期間開咗字母盤就唔開）
    it('should open with the latest handler', () => {
        const { onOpenList, press, rerender } = renderOpener(true);
        press();
        const latest = vi.fn();
        rerender({ hasColumn: true, onOpenList: latest });
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs));
        expect(latest).toHaveBeenCalledTimes(1);
        expect(onOpenList).not.toHaveBeenCalled();
    });

    it('should drop a pending opening when the scene goes away', () => {
        const { onOpenList, press, unmount } = renderOpener(true);
        press();
        unmount();
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs));
        expect(onOpenList).not.toHaveBeenCalled();
    });
});
