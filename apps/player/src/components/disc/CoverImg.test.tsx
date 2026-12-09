import { act, fireEvent, render } from '@testing-library/react';
import { isCoverFailed, markCoverFailed, resetCoverFailures } from './coverFailures';
import { CoverImg } from './CoverImg';

const HREF = 'https://img.example/cover.webp';

afterEach(resetCoverFailures);

// 審計 A-001：HTML 版封面同 SVG 版（DiscCover）用同一份失敗記錄同 CORS 模式
describe('CoverImg', () => {
    it('should load the image in CORS mode as decoration', () => {
        const { container } = render(<CoverImg href={HREF} />);
        const img = container.querySelector('img');
        expect(img).toHaveAttribute('crossorigin', 'anonymous');
        expect(img).toHaveAttribute('alt', '');
    });

    it('should mark the shared record when the image fails', () => {
        const { container } = render(<CoverImg href={HREF} />);
        fireEvent.error(container.querySelector('img') as HTMLImageElement);
        expect(isCoverFailed(HREF)).toBe(true);
        expect(container.querySelector('img')).toBeNull();
    });

    it('should hide itself when the same image failed elsewhere', () => {
        const { container } = render(<CoverImg href={HREF} />);
        act(() => markCoverFailed(HREF));
        expect(container.querySelector('img')).toBeNull();
    });
});
