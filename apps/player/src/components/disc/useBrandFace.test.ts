import { act, renderHook } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { markCoverFailed, resetCoverFailures } from './coverFailures';
import { DISC_FACE } from './discFace';
import { DISC_STYLE } from './discStyle';
import { type BrandFaceHookInput, useBrandFace } from './useBrandFace';

const ACCENT = '#c8243a';
const COVER = 'https://img.example/cover.webp';
const THUMB = 'https://img.example/thumb.webp';

const input = (overrides: Partial<BrandFaceHookInput> = {}): BrandFaceHookInput => ({
    identity: { category: 'album', title: 'Apollo 18', hasCover: true },
    discStyle: DISC_STYLE.VINYL_LABEL,
    accent: ACCENT,
    failureUrls: [THUMB, COVER],
    ...overrides,
});

afterEach(resetCoverFailures);

// 審計 A-002：碟同正方專輯圖共用嘅碟面 hook
describe('useBrandFace', () => {
    it('should keep the cover face while any drawn image still loads', () => {
        const { result } = renderHook(() => useBrandFace(input(), PHONE_LAYOUT));
        act(() => markCoverFailed(COVER));
        expect(result.current.look.face).toBe(DISC_FACE.COVER);
        expect(result.current.brand).toBeNull();
    });

    it('should switch to the failed label in the accent when every image fails', () => {
        const { result } = renderHook(() => useBrandFace(input(), PHONE_LAYOUT));
        act(() => {
            markCoverFailed(COVER);
            markCoverFailed(THUMB);
        });
        expect(result.current.look.face).toBe(DISC_FACE.FAILED);
        expect(result.current.brand?.label.fill).toBe(ACCENT);
    });

    it('should give no label for the Favourites disc', () => {
        const { result } = renderHook(() =>
            useBrandFace(input({ identity: null, failureUrls: [] }), PHONE_LAYOUT),
        );
        expect(result.current.brand).toBeNull();
    });
});
