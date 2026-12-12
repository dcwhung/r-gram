import { render, screen } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import type { HeldTrackRow, TrackColumnView } from '../../app/heldTracksView';
import { DUO_OPEN_PORTRAIT } from '../../stage/layouts/duoOpenPortrait';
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

const gridOf = (view: TrackColumnView, top: number) => (
    <svg>
        <TrackGrid
            layout={LAYOUT}
            held={view}
            top={top}
            albumTitle="ROOM"
            measure={estimateTextWidth}
        />
    </svg>
);

const renderGrid = (view: TrackColumnView, top = LAYOUT.heldTracks.top) => {
    const result = render(gridOf(view, top));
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

/*
 * B-154（用戶 2026-12-11；Duo 設計稿 gridFloat()、col-float、MOTION.gridFloatMs／gridColumnStaggerMs）：欄頂 300 ↔ 440
 * 轉位時，每欄由右上（同逐行飄落一樣嘅 --enter-dx、--enter-dy）淡入飄去新位，一欄飄完先到下一欄（左 → 中 → 右）。
 * 第一次出現唔飄；減少動態效果即跳（CSS）
 */
describe('TrackGrid column float', () => {
    const columns = (container: HTMLElement) => [
        ...container.querySelectorAll<SVGGElement>('[data-part="grid-col"]'),
    ];
    const delays = (container: HTMLElement) =>
        columns(container).map((column) => column.style.getPropertyValue('--col-delay'));
    const stagger = MOTION.scene.gridColumnStaggerMs;

    it('should not float the columns when the grid first shows', () => {
        const { container } = renderGrid(held(rowsOf(33)));
        expect(columns(container)).toHaveLength(3);
        expect(container.querySelector('.grid-col-float')).toBeNull();
    });

    it('should float the columns in one after another at the new top when the top changes', () => {
        const { container, rerender, all } = renderGrid(held(rowsOf(33)));
        rerender(gridOf(held(rowsOf(33)), 440));
        expect(
            columns(container).every((column) => column.classList.contains('grid-col-float')),
        ).toBe(true);
        expect(delays(container)).toEqual(['0ms', `${stagger}ms`, `${stagger * 2}ms`]);
        expect(xy(all('held-number')[0])).toEqual(['74', '465']);
        expect(columns(container)[1]?.querySelector('[data-part="held-number"]')).toHaveTextContent(
            '12',
        );
    });

    it('should float again from the start on the next change', () => {
        const { container, rerender } = renderGrid(held(rowsOf(12)), 440);
        rerender(gridOf(held(rowsOf(12)), 300));
        const first = columns(container)[0];
        rerender(gridOf(held(rowsOf(12)), 440));
        expect(columns(container)[0]).not.toBe(first);
        expect(columns(container)[0]).toHaveClass('grid-col-float');
    });

    // B-164 ①：已經逐行飄落過嘅欄轉位，只係逐欄飄，唔會逐行再飄（兩個起點偏移唔疊埋）
    it('should float the columns only, not the rows again, when the top changes', () => {
        const { container, rerender } = renderGrid(held(rowsOf(3), true), 300);
        rerender(gridOf(held(rowsOf(3), true), 440));
        expect(columns(container)[0]).toHaveClass('grid-col-float');
        expect(container.querySelector('.held-row-in')).toBeNull();
    });

    it('should float the grey line of an album without tracks too', () => {
        const { container, rerender } = renderGrid(held([]), 300);
        rerender(gridOf(held([]), 440));
        const empty = container.querySelector('[data-part="held-empty"]');
        expect(empty?.closest('[data-part="grid-col"]')).toHaveClass('grid-col-float');
        expect(xy(empty ?? undefined)).toEqual(['74', '465']);
    });
});

/*
 * T-167d（CR-030 D220；設計稿 DUO_OPEN_PORTRAIT.TRACKLIST、trackGrid()）：打開・直機蓋用盡闊度（74–1006）分欄：
 * 8 行 × 最多 4 欄 = 32 首；欄闊固定 (1006 − 74) ÷ 4 = 233（歌少就只用左邊幾欄）；放唔落嘅歌唔畫、歌名太長用「…」。
 * S-924：設計稿冇 solidHaloFrom，歌名全部用漸變白邊，歌號冇白邊
 */
describe('TrackGrid in the Duo open portrait lid', () => {
    const LID = DUO_OPEN_PORTRAIT;
    const COL_WIDTH = (1006 - 74) / 4;
    const renderLid = (view: TrackColumnView, top = LID.heldTracks.top) => {
        const result = render(
            <svg>
                <TrackGrid
                    layout={LID}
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
        return { ...result, all };
    };

    it('should keep a few tracks in one column on the left', () => {
        const { all } = renderLid(held(rowsOf(3)));
        expect(all('held-number').map(xy)).toEqual([
            ['74', '313'],
            ['74', '359'],
            ['74', '405'],
        ]);
        expect(all('held-title')[0]).toHaveAttribute('x', '120');
    });

    it('should fill eight rows by four columns and leave out the tracks that do not fit', () => {
        const { all } = renderLid(held(rowsOf(40)));
        const numbers = all('held-number');
        expect(numbers).toHaveLength(32);
        expect(numbers.map((text) => text.getAttribute('x'))).toEqual(
            [0, 1, 2, 3].flatMap((col) => Array<string>(8).fill(String(74 + col * COL_WIDTH))),
        );
        expect(numbers[7]).toHaveAttribute('y', String(290 + 46 * 7.5));
        expect(numbers[31]).toHaveTextContent('32');
    });

    it('should cut a title that does not fit its column with an ellipsis', () => {
        const { all } = renderLid(held([...rowsOf(31), row(32, true, LONG_TITLE)]));
        const title = all('held-title')[31]?.textContent ?? '';
        expect(title.endsWith('…')).toBe(true);
        expect(
            estimateTextWidth(title, { family: 'mixed', size: 24, weight: 500, spacing: 0 }),
        ).toBeLessThanOrEqual(COL_WIDTH - 46 - 16);
    });

    it('should halo every title with the left-to-right fade and leave the numbers bare', () => {
        const { all, container } = renderLid(held(rowsOf(32)));
        expect(all('held-number').every((text) => !text.hasAttribute('stroke'))).toBe(true);
        const ids = new Set(all('held-title').map((text) => text.getAttribute('stroke')));
        expect(ids.size).toBe(1);
        const id = /url\(#(.+)\)/.exec([...ids][0] ?? '')?.[1];
        const stops = [
            ...(container.querySelector(`[id="${id}"]`)?.querySelectorAll('stop') ?? []),
        ];
        expect(stops.map((stop) => stop.getAttribute('stop-opacity'))).toEqual(['0', '0.5']);
    });

    it('should start the rows lower when the column makes room for the mini turntable', () => {
        const { all } = renderLid(held(rowsOf(8)), 360);
        expect(all('held-number').map((text) => text.getAttribute('y'))[0]).toBe('383');
        expect(all('held-number').map((text) => text.getAttribute('y'))[7]).toBe(
            String(360 + 46 * 7.5),
        );
    });

    // S-938：設計稿淨打開・橫（floatTop）先逐欄飄；打開・直欄頂 290 ↔ 360 即時跳位
    it('should jump to the new top at once without floating the columns', () => {
        const { container, rerender, all } = renderLid(held(rowsOf(3)), LID.heldTracks.top);
        rerender(
            <svg>
                <TrackGrid
                    layout={LID}
                    held={held(rowsOf(3))}
                    top={LID.heldTracks.topAway ?? 0}
                    albumTitle="ROOM"
                    measure={estimateTextWidth}
                />
            </svg>,
        );
        expect(container.querySelector('.grid-col-float')).toBeNull();
        expect(Number(all('held-number')[0]?.getAttribute('y'))).toBeGreaterThan(
            LID.heldTracks.topAway ?? 0,
        );
    });
});
