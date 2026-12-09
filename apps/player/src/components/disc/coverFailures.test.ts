import { act, renderHook } from '@testing-library/react';
import {
    allCoversFailed,
    isCoverFailed,
    markCoverFailed,
    resetCoverFailures,
    useCoversFailed,
} from './coverFailures';

const THUMB = 'https://api.example/img/a-thumb.webp';
const COVER = 'https://api.example/img/a.webp';

/* T-158（Functional Spec D202；R-41）：共用嘅封面失敗記錄 */
describe('coverFailures', () => {
    afterEach(resetCoverFailures);

    it('should remember a failed address until reset', () => {
        expect(isCoverFailed(COVER)).toBe(false);
        markCoverFailed(COVER);
        expect(isCoverFailed(COVER)).toBe(true);
        resetCoverFailures();
        expect(isCoverFailed(COVER)).toBe(false);
    });

    // D202：縮圖成功而大封面失敗 = 照用縮圖；兩張都失敗先算
    it('should count a disc as failed only when every image it draws has failed', () => {
        markCoverFailed(COVER);
        expect(allCoversFailed([THUMB, COVER])).toBe(false);
        expect(allCoversFailed([null, COVER])).toBe(true);
        markCoverFailed(THUMB);
        expect(allCoversFailed([THUMB, COVER])).toBe(true);
    });

    it('should not count a disc with no image as failed', () => {
        expect(allCoversFailed([null, null])).toBe(false);
        expect(allCoversFailed([])).toBe(false);
    });

    it('should tell every subscriber when a cover fails', () => {
        const first = renderHook(() => useCoversFailed([null, COVER]));
        const second = renderHook(() => useCoversFailed([null, COVER]));
        expect(first.result.current).toBe(false);
        act(() => markCoverFailed(COVER));
        expect(first.result.current).toBe(true);
        expect(second.result.current).toBe(true);
    });

    it('should try again when the address changes', () => {
        markCoverFailed(COVER);
        const hook = renderHook(({ url }) => useCoversFailed([null, url]), {
            initialProps: { url: COVER },
        });
        expect(hook.result.current).toBe(true);
        hook.rerender({ url: 'https://api.example/img/b.webp' });
        expect(hook.result.current).toBe(false);
    });
});
