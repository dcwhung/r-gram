import { act, render } from '@testing-library/react';
import { Profiler } from 'react';
import type { TrackRow } from '../../app/heldTracksView';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth } from '../../utils/textMeasure';
import { createSkipMotion, type SkipDrag } from './skipMotion';
import { SkipPreview } from './SkipPreview';

/** 佔位歌名，唔係真歌名 */
const ROWS: TrackRow[] = [1, 2, 3, 4, 5].map((no) => ({
    id: `t${no}`,
    no,
    number: String(no).padStart(2, '0'),
    title: `佔位歌名${no}`,
    playable: true,
    note: null,
}));
const SKIP = { rows: ROWS, index: 2, accent: '#2b4c7e' };
const NEXT: SkipDrag = { step: 1, target: { kind: 'track', trackId: 't4' } };
const RESTART: SkipDrag = { step: -1, target: { kind: 'restart' } };

const renderPreview = (drag: SkipDrag, onRender = () => {}) => {
    const motion = createSkipMotion();
    const view = render(
        <svg>
            <Profiler id="skip" onRender={onRender}>
                <SkipPreview
                    layout={PHONE_LAYOUT}
                    skip={SKIP}
                    drag={drag}
                    motion={motion}
                    measure={estimateTextWidth}
                />
            </Profiler>
        </svg>,
    );
    return { ...view, motion };
};
const row = (container: HTMLElement, j: number) =>
    container.querySelector(`[data-skip-row="${j}"]`);
const fillOpacity = (element: Element | null | undefined) =>
    Number(element?.getAttribute('fill-opacity'));

/* T-140（CR-018 D163；設計稿第 24 版 B2 swipeArcPreview()） */
describe('SkipPreview', () => {
    it('should stay out of the way of screen readers and pointers', () => {
        const { container } = renderPreview(NEXT);
        const root = container.querySelector('[data-part="skip-preview"]');
        expect(root).toHaveAttribute('aria-hidden', 'true');
        expect(root).toHaveAttribute('pointer-events', 'none');
        expect(container.querySelector('[tabindex]')).toBeNull();
    });

    it('should wash the disc ring and light the rows as the finger moves', () => {
        const { container, motion } = renderPreview(NEXT);
        const wash = container.querySelector('[data-skip="wash"]');
        expect(fillOpacity(wash)).toBe(0);
        act(() => motion.set(1));
        expect(fillOpacity(wash)).toBeCloseTo(PHONE_LAYOUT.skipPreview.wash, 10);
        // 過咗門檻：目標行（下一首）喺中心：42 粗、最光
        const title = row(container, 1)?.querySelector('[data-skip="title"]');
        expect(fillOpacity(title)).toBeCloseTo(PHONE_LAYOUT.skipPreview.peak, 4);
        expect(title).toHaveClass('arc-title--focus');
        expect(title).toHaveAttribute('font-size', '42');
    });

    // T-118、T-133：文字層唔用 opacity（WebKit 剪中文字頂）
    it('should never set opacity on its layers', () => {
        const { container, motion } = renderPreview(NEXT);
        act(() => motion.set(0.6));
        container.querySelectorAll('[data-part="skip-preview"] *').forEach((element) => {
            expect(element).not.toHaveAttribute('opacity');
        });
    });

    // A8：淨係目標行有 icon（下一首 ⏩；上一首同重頭播起 ⏪），專輯色；開始拖 0.4，過門檻全光
    it('should put the icon before the number of the target row only', () => {
        const { container, motion } = renderPreview(NEXT);
        const icons = container.querySelectorAll('[data-skip="icon"]');
        expect(icons).toHaveLength(1);
        expect(row(container, 1)?.querySelector('[data-skip="icon"]')).toHaveAttribute(
            'data-icon',
            'skipNext',
        );
        expect(icons[0]?.querySelector('[data-part="icon"]')).toHaveAttribute('fill', SKIP.accent);
        act(() => motion.set(1));
        expect(fillOpacity(icons[0])).toBeCloseTo(PHONE_LAYOUT.skipPreview.peak, 4);
    });

    it('should write 重頭播起 without a number above for a restart, with the back icon', () => {
        const { container } = renderPreview(RESTART);
        const target = row(container, -1);
        expect(target?.querySelector('[data-skip="title"]')?.textContent).toBe('重頭播起');
        expect(target?.querySelector('[data-skip="number"]')).toBeNull();
        expect(target?.querySelector('[data-skip="icon"]')).toHaveAttribute(
            'data-icon',
            'skipBack',
        );
        expect(row(container, -2)).toBeNull();
    });

    it('should move the rows without rendering React again', () => {
        const onRender = vi.fn();
        const { container, motion } = renderPreview(NEXT, onRender);
        const renders = onRender.mock.calls.length;
        const before = row(container, 1)?.querySelector('[data-skip="title"]')?.getAttribute('y');
        act(() => motion.set(0.5));
        act(() => motion.set(0.9));
        const after = row(container, 1)?.querySelector('[data-skip="title"]')?.getAttribute('y');
        expect(after).not.toBe(before);
        expect(onRender.mock.calls.length).toBe(renders);
    });

    it('should hide rows beyond the preview rows', () => {
        const { container, motion } = renderPreview(NEXT);
        act(() => motion.set(1));
        expect(row(container, -2)).toHaveAttribute('visibility', 'hidden');
        expect(row(container, 2)).not.toHaveAttribute('visibility');
    });

    it('should fade everything out on the fade after a commit', () => {
        const { container, motion } = renderPreview(NEXT);
        act(() => motion.set(1, 0));
        expect(fillOpacity(container.querySelector('[data-skip="wash"]'))).toBe(0);
        expect(fillOpacity(row(container, 1)?.querySelector('[data-skip="title"]'))).toBe(0);
    });
});
