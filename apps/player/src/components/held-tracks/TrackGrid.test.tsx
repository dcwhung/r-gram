import { render, screen } from '@testing-library/react';
import type { HeldTrackRow, TrackColumnView } from '../../app/heldTracksView';
import { SPLIT_CONTROLS as LAYOUT } from '../../stage/layouts/duoSplit';
import { estimateTextWidth } from '../../utils/textMeasure';
import { TrackGrid } from './TrackGrid';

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

const rowsOf = (count: number) => Array.from({ length: count }, (_, index) => row(index + 1));
const LONG_TITLE = '一首非常非常非常非常非常非常非常非常非常長的歌名';

const renderGrid = (view: TrackColumnView, top = LAYOUT.heldTracks.top) => {
    const result = render(
        <svg>
            <TrackGrid
                layout={LAYOUT}
                held={view}
                top={top}
                albumTitle="ROOM"
                measure={estimateTextWidth}
            />
        </svg>,
    );
    const all = (name: string) => [
        ...result.container.querySelectorAll<SVGTextElement>(`[data-part="${name}"]`),
    ];
    /** 白邊參照嘅漸層（url(#id) → 元素） */
    const haloOf = (text: Element | undefined) => {
        const id = /url\(#(.+)\)/.exec(text?.getAttribute('stroke') ?? '')?.[1];
        return result.container.querySelector(`[id="${id}"]`);
    };
    return { ...result, all, haloOf };
};

const xy = (text: Element | undefined) => [text?.getAttribute('x'), text?.getAttribute('y')];

/*
 * T-091d（CR-030 D220；設計稿 trackGrid()、SPLIT_CONTROLS.TRACKLIST）：Duo 打開・橫左屏嘅分欄歌單欄。
 * 純睇、唔捲：行唔㩒得、唔入 Tab 次序；未有音檔 = 灰色；放唔落嘅歌名用「…」
 */
describe('TrackGrid', () => {
    it('should list every track for screen readers under the album name', () => {
        renderGrid(held([row(1), row(2, false)]));
        const list = screen.getByRole('list', { name: 'ROOM 的歌曲' });
        expect(list).not.toHaveAttribute('tabindex');
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
        expect(screen.getByRole('listitem', { name: '第 2 首：歌 2（未有音檔）' })).toHaveClass(
            'held-row--off',
        );
    });

    // 設計稿：歌號 x、歌名 x + numberW 52；中線 = top + pitch × (行 + 0.5)
    it('should put the numbers and titles of a short album in one column', () => {
        const { all } = renderGrid(held(rowsOf(3)));
        expect(all('held-number').map(xy)).toEqual([
            ['74', '325'],
            ['74', '375'],
            ['74', '425'],
        ]);
        expect(all('held-title').map(xy)[2]).toEqual(['126', '425']);
        expect(all('held-number')[0]).toHaveTextContent('01');
        expect(all('held-number')[0]).toHaveAttribute('fill', '#c8442b');
    });

    it('should spread a long album over three columns of eleven rows', () => {
        const { all } = renderGrid(held(rowsOf(33)));
        const numbers = all('held-number');
        expect(numbers).toHaveLength(33);
        // 屬性數字一位小數（svgNumber px）
        expect(xy(numbers[11])).toEqual(['322.7', '325']);
        expect(xy(numbers[32])).toEqual(['571.3', '825']);
    });

    it('should start below the song name when it is given that top', () => {
        const { all } = renderGrid(held(rowsOf(1)), 440);
        expect(xy(all('held-number')[0])).toEqual(['74', '465']);
    });

    it('should cut a title that does not fit its column with an ellipsis', () => {
        const { all } = renderGrid(held([...rowsOf(11), row(12, true, LONG_TITLE)]));
        const title = all('held-title')[11]?.textContent ?? '';
        expect(title.endsWith('…')).toBe(true);
        expect(
            estimateTextWidth(title, { family: 'mixed', size: 26, weight: 500, spacing: 0 }),
        ).toBeLessThanOrEqual(746 / 2 - 52 - 16);
    });

    // 設計稿 gridHalo()：第 1 欄用漸變白邊；第 2 欄起（solidHaloFrom 1）用實色淡邊框，歌號都有
    it('should fade the halo in the first column and keep it solid from the second', () => {
        const { all, haloOf } = renderGrid(held(rowsOf(12)));
        const stops = (text: Element | undefined) =>
            [...(haloOf(text)?.querySelectorAll('stop') ?? [])].map((stop) =>
                stop.getAttribute('stop-opacity'),
            );
        expect(stops(all('held-title')[0])).toEqual(['0', '0.5']);
        expect(stops(all('held-number')[0])).toEqual(['0', '0.5']);
        expect(stops(all('held-title')[6])).toEqual(['0.5', '0.5']);
        expect(stops(all('held-number')[6])).toEqual(['0.5', '0.5']);
        expect(haloOf(all('held-title')[6])?.querySelector('stop')).toHaveAttribute(
            'stop-color',
            '#ffffff',
        );
    });

    it('should write one grey line for an album without tracks', () => {
        const { container } = renderGrid(held([]), 440);
        const empty = container.querySelector('[data-part="held-empty"]');
        expect(empty).toHaveTextContent('尚未有歌曲');
        expect(xy(empty ?? undefined)).toEqual(['74', '465']);
    });

    // 設計稿 panelFresh：字母盤開住時出現 = 逐行飄落（delay = 行 × min(60, 560 ÷ 行數)）；鬆手之後出現唔飄
    it('should float the rows in one after another when the dial is open', () => {
        const { container } = renderGrid(held(rowsOf(3), true));
        const items = [...container.querySelectorAll<SVGGElement>('[role="listitem"]')];
        expect(items.every((item) => item.classList.contains('held-row-in'))).toBe(true);
        expect(items.map((item) => item.style.getPropertyValue('--enter-delay'))).toEqual([
            '0ms',
            '60ms',
            '120ms',
        ]);
    });

    it('should show the rows at once when the dial is closed', () => {
        const { container } = renderGrid(held(rowsOf(3)));
        expect(container.querySelector('.held-row-in')).toBeNull();
    });
});
