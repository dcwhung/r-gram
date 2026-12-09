import { render } from '@testing-library/react';
import type { HeldTrackRow, TrackColumnView } from '../../app/heldTracksView';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth } from '../../utils/textMeasure';
import { HeldTrackList } from './HeldTrackList';

const row = (no: number, playable = true, title = `歌 ${no}`): HeldTrackRow => ({
    id: `room-${String(no).padStart(2, '0')}`,
    no,
    number: String(no).padStart(2, '0'),
    title,
    playable,
    note: null,
});

const held = (rows: readonly HeldTrackRow[], dialOpen = false): TrackColumnView => ({
    albumId: 'room',
    accent: '#c8442b',
    rows,
    emptyText: '尚未有歌曲',
    dialOpen,
});

const LONG = Array.from({ length: 30 }, (_, index) => row(index + 1));
const LONG_TITLE = '一首非常非常非常非常非常非常長的歌名不會放得下';

const column = (view: TrackColumnView) => (
    <svg>
        <HeldTrackList
            layout={PHONE_LAYOUT}
            held={view}
            albumTitle="ROOM"
            measure={estimateTextWidth}
        />
    </svg>
);

const titles = (root: ParentNode) => [...root.querySelectorAll('[data-part="held-title"]')];

/** 歌名白邊參照嘅漸層（url(#id) → 元素） */
const haloGradient = (container: HTMLElement, text: Element) => {
    const [, id = ''] = /^url\(#(.+)\)$/.exec(text.getAttribute('stroke') ?? '') ?? [];
    return container.querySelector(`linearGradient[id="${id}"]`);
};

const expectHalo = (container: HTMLElement, text: Element) => {
    expect(text).toHaveAttribute('stroke-width', '6');
    expect(text).toHaveAttribute('stroke-linejoin', 'round');
    expect(text).toHaveAttribute('paint-order', 'stroke');
    expect(haloGradient(container, text)).not.toBeNull();
};

/*
 * D179（設計稿第 25 版 TITLE_HALO.fade50、gTitleHalo50）：歌單欄每個歌名有幼白邊（總闊 6，字外面見到一半），
 * 由左至右漸變（每行跟自己歌名嘅闊度：最左 alpha 0 → 最右 alpha 0.5）；歌號冇
 */
describe('HeldTrackList title halo', () => {
    it('should give every title a thin round halo painted with the halo gradient', () => {
        const { container } = render(column(held([row(1), row(2), row(3)])));
        const all = titles(container);
        expect(all).toHaveLength(3);
        all.forEach((text) => expectHalo(container, text));
    });

    it('should fade the halo from clear white on the left to half white on the right', () => {
        const { container } = render(column(held([row(1)])));
        const [text] = titles(container);
        const gradient = text ? haloGradient(container, text) : null;
        expect(gradient).toHaveAttribute('gradientUnits', 'objectBoundingBox');
        const stops = [...(gradient?.querySelectorAll('stop') ?? [])].map((stop) => [
            stop.getAttribute('offset'),
            stop.getAttribute('stop-color'),
            stop.getAttribute('stop-opacity'),
        ]);
        expect(stops).toEqual([
            ['0', '#ffffff', '0'],
            ['1', '#ffffff', '0.5'],
        ]);
    });

    it('should share one gradient between all the rows of the column', () => {
        const { container } = render(column(held([row(1), row(2)])));
        const refs = new Set(titles(container).map((text) => text.getAttribute('stroke')));
        expect(refs.size).toBe(1);
    });

    it('should give each column its own gradient id', () => {
        const { container } = render(
            <>
                {column(held([row(1)]))}
                {column(held([row(2)]))}
            </>,
        );
        const refs = new Set(titles(container).map((text) => text.getAttribute('stroke')));
        expect(refs.size).toBe(2);
    });

    it('should leave the track numbers without a halo', () => {
        const { container } = render(column(held([row(1), row(2)])));
        container.querySelectorAll('[data-part="held-number"]').forEach((number) => {
            expect(number).not.toHaveAttribute('stroke');
            expect(number).not.toHaveAttribute('stroke-width');
            expect(number).not.toHaveAttribute('paint-order');
        });
    });

    it('should halo a title ending with an ellipsis', () => {
        const { container } = render(column(held([row(1, true, LONG_TITLE)])));
        const [text] = titles(container);
        expect(text?.textContent?.endsWith('…')).toBe(true);
        if (text) expectHalo(container, text);
    });

    it('should halo a greyed-out title and keep it grey', () => {
        const { container } = render(column(held([row(1, false)])));
        const [text] = titles(container);
        expect(text?.closest('.held-row--off')).not.toBeNull();
        if (text) expectHalo(container, text);
    });

    it('should halo the rows that float in', () => {
        const { container } = render(column(held([row(1), row(2)], true)));
        const floating = [...container.querySelectorAll('.held-row-in')];
        expect(floating).toHaveLength(2);
        floating.forEach((entering) =>
            titles(entering).forEach((text) => expectHalo(container, text)),
        );
    });

    it('should halo the rows that fade out when the column shrinks', () => {
        vi.useFakeTimers();
        const { container, rerender } = render(column(held(LONG, true)));
        rerender(column(held(LONG)));
        const ghosts = container.querySelector('[data-part="held-ghosts"]');
        const faded = ghosts ? titles(ghosts) : [];
        expect(faded.length).toBeGreaterThan(0);
        faded.forEach((text) => expectHalo(container, text));
        vi.useRealTimers();
    });
});
