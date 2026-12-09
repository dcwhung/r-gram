import { render } from '@testing-library/react';
import { RotateTitle } from './RotateTitle';

const BOX_WIDTH = 300;

/** jsdom 冇版面：歌名框闊 BOX_WIDTH，歌名字闊 textWidth */
const fakeWidths = (textWidth: number) => {
    const box = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get');
    const text = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get');
    box.mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('rotate-notice__title') ? BOX_WIDTH : 0;
    });
    text.mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('rotate-notice__title-text') ? textWidth : 0;
    });
};

afterEach(() => vi.restoreAllMocks());

describe('RotateTitle', () => {
    it('should show the title still when it fits', () => {
        fakeWidths(200);
        const { container, getByText } = render(<RotateTitle title="畫出彩虹" />);
        expect(getByText('畫出彩虹')).toBeInTheDocument();
        expect(container.querySelector('[data-marquee]')).toBeNull();
    });

    // 用戶 2026-12-09：歌名出唔晒要用跑馬燈
    it('should scroll the title as a marquee when it is too long', () => {
        fakeWidths(500);
        const { container } = render(<RotateTitle title="同桌的你，畢業以後" />);
        const track = container.querySelector<HTMLElement>('[data-marquee]');
        expect(track).not.toBeNull();
        expect(track?.style.getPropertyValue('--marquee-shift')).toMatch(/^-\d/);
        expect(track?.style.getPropertyValue('--marquee-ms')).toMatch(/ms$/);
    });

    it('should hide the repeated copy from assistive technology', () => {
        fakeWidths(500);
        const { container } = render(<RotateTitle title="同桌的你，畢業以後" />);
        const copies = container.querySelectorAll('.rotate-notice__title-text');
        expect(copies).toHaveLength(2);
        expect(copies[1]).toHaveAttribute('aria-hidden', 'true');
    });
});
