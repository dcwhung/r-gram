import { act, fireEvent, render } from '@testing-library/react';
import { isCoverFailed, markCoverFailed, resetCoverFailures } from '../disc/coverFailures';
import { DISC_STYLE } from '../disc/discStyle';
import { RotateCover, type RotateCoverView } from './RotateCover';

const ACCENT = '#c8243a';

const view = (overrides: Partial<RotateCoverView> = {}): RotateCoverView => ({
    coverUrl: null,
    thumbUrl: null,
    accent: ACCENT,
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: { category: 'album', title: 'Apollo 18', hasCover: false },
    ...overrides,
});

const labelOf = (container: HTMLElement) => container.querySelector('[data-part="brand-label"]');

// 封面失敗係全 app 共用記錄（D202）：每個測試之後清走，唔好影響下一個
afterEach(resetCoverFailures);

// 用戶 2026-12-09 真機：冇封面時專輯圖要跟碟嘅圓標樣式，唔係淨係一塊色
describe('RotateCover without cover art', () => {
    it('should draw the Single label for a single with no cover', () => {
        const single = view({
            identity: { category: 'single', title: '終於好天氣', hasCover: false },
        });
        const { container } = render(<RotateCover view={single} />);
        expect(labelOf(container)).not.toBeNull();
        expect(container.querySelector('[data-part="brand-word"]')).toHaveTextContent('Single');
        expect(container.querySelector('img')).toBeNull();
    });

    it('should draw the album label with the album title for an album with no cover', () => {
        const { container } = render(<RotateCover view={view()} />);
        expect(container.querySelector('[data-part="brand-word"]')).toHaveTextContent('Apollo 18');
    });

    // 用戶 2026-12-09：專輯圖嘅 RubberBand logo 放正中間（碟面上面嘅 logo 照舊壓上面）
    it('should centre the RubberBand logo in the square cover', () => {
        const { container } = render(<RotateCover view={view()} />);
        const logo = container.querySelector('[data-part="brand-label"] image') as SVGImageElement;
        const top = Number(logo.getAttribute('y'));
        const height = Number(logo.getAttribute('height'));
        expect(top + height / 2).toBeCloseTo(0, 1);
    });

    it('should switch to the label when the cover fails to load', () => {
        const withCover = view({
            coverUrl: 'https://img.example/cover.webp',
            identity: { category: 'album', title: 'Apollo 18', hasCover: true },
        });
        const { container } = render(<RotateCover view={withCover} />);
        expect(labelOf(container)).toBeNull();
        fireEvent.error(container.querySelector('img') as HTMLImageElement);
        expect(labelOf(container)).not.toBeNull();
    });

    it('should keep the plain accent square for the Favourites disc', () => {
        const { container } = render(<RotateCover view={view({ identity: null })} />);
        expect(labelOf(container)).toBeNull();
        expect(container.querySelector('img')).toBeNull();
    });

    it('should hide the drawing from assistive technology', () => {
        const { container } = render(<RotateCover view={view()} />);
        expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
});

describe('RotateCover with cover art', () => {
    it('should show the cover image', () => {
        const withCover = view({
            coverUrl: 'https://img.example/cover.webp',
            identity: { category: 'album', title: 'Apollo 18', hasCover: true },
        });
        const { container } = render(<RotateCover view={withCover} />);
        expect(container.querySelector('img')).toHaveAttribute(
            'src',
            'https://img.example/cover.webp',
        );
        expect(labelOf(container)).toBeNull();
    });
});

const COVER = 'https://img.example/cover.webp';
const THUMB = 'https://img.example/thumb.webp';

const coverView = (overrides: Partial<RotateCoverView> = {}): RotateCoverView =>
    view({
        coverUrl: COVER,
        identity: { category: 'album', title: 'Apollo 18', hasCover: true },
        ...overrides,
    });

// 審計 A-001／A-024：正方圖要跟共用嘅封面失敗記錄（D202「一處失敗，全部同時換」），同碟一樣
describe('RotateCover with the shared cover failures', () => {
    it('should switch to the label when the cover failed elsewhere', () => {
        const { container } = render(<RotateCover view={coverView()} />);
        act(() => markCoverFailed(COVER));
        expect(labelOf(container)).not.toBeNull();
        expect(container.querySelector('img')).toBeNull();
    });

    it('should show the thumbnail when only the full cover fails', () => {
        const { container } = render(<RotateCover view={coverView({ thumbUrl: THUMB })} />);
        act(() => markCoverFailed(COVER));
        expect(labelOf(container)).toBeNull();
        expect(container.querySelector('img')).toHaveAttribute('src', THUMB);
    });

    it('should record its own load failure in the shared record', () => {
        const { container } = render(<RotateCover view={coverView()} />);
        fireEvent.error(container.querySelector('img') as HTMLImageElement);
        expect(isCoverFailed(COVER)).toBe(true);
    });

    it('should load the cover in CORS mode like the disc does', () => {
        const { container } = render(<RotateCover view={coverView()} />);
        expect(container.querySelector('img')).toHaveAttribute('crossorigin', 'anonymous');
    });
});
