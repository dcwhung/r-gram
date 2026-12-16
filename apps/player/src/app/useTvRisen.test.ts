import { renderHook } from '@testing-library/react';
import type { StageMode } from '../stage/deviceClass';
import { useTvRisen } from './useTvRisen';

const renderRisen = (mode: StageMode, tvOpen: boolean) =>
    renderHook(
        (props: { mode: StageMode; tvOpen: boolean }) => useTvRisen(props.mode, props.tvOpen),
        {
            initialProps: { mode, tvOpen },
        },
    );

/* S-866（T-166c 由「係咪 split」改為「模式有冇變」）：轉機時電視已經開住 = 新舞台嘅電視一出就係升完嘅樣 */
describe('useTvRisen', () => {
    it('should let a freshly opened TV rise', () => {
        const { result, rerender } = renderRisen('closed', false);
        rerender({ mode: 'closed', tvOpen: true });
        expect(result.current).toBe(false);
    });

    it.each([
        ['closed', 'split'],
        ['split', 'closed'],
        ['closed', 'rotate'],
        ['portrait', 'split'],
    ] as const)('should keep the TV up when the stage turns from %s to %s', (from, to) => {
        const { result, rerender } = renderRisen(from, true);
        rerender({ mode: to, tvOpen: true });
        expect(result.current).toBe(true);
    });

    it('should let the TV rise again once it was put away', () => {
        const { result, rerender } = renderRisen('closed', true);
        rerender({ mode: 'split', tvOpen: true });
        rerender({ mode: 'split', tvOpen: false });
        expect(result.current).toBe(false);
        rerender({ mode: 'split', tvOpen: true });
        expect(result.current).toBe(false);
    });

    it('should not raise a TV that was closed while the stage turned', () => {
        const { result, rerender } = renderRisen('closed', false);
        rerender({ mode: 'split', tvOpen: false });
        expect(result.current).toBe(false);
    });

    // B-169 ②：轉機同開電視喺同一次 render 發生：轉機之前電視未開，新電視照行開場（由下面升起）
    it('should let a TV opened in the same render as the stage turn rise', () => {
        const { result, rerender } = renderRisen('closed', false);
        rerender({ mode: 'split', tvOpen: true });
        expect(result.current).toBe(false);
    });
});
