import { render } from '@testing-library/react';
import { rollRows } from '../../lyrics/rollPosition';
import { fitStage } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
import { estimateTextWidth } from '../../utils/textMeasure';
import { PausedColumn } from './PausedColumn';

/** 佔位歌詞（唔係真歌詞）：40 句，每 4 句一個空行，放唔晒一欄 */
const LINES = Array.from({ length: 40 }, (_, at) => ({
    t: (5 + at * 3) * 1000,
    text: at % 4 === 3 ? '' : `歌詞佔位第 ${at + 1} 句`,
}));
const SOURCE = rollRows(LINES);
const { plain } = PHONE_LAYOUT.booklet.lyrics;
const PITCH = plain.size * plain.pitch;
const ROOM = plain.bottom - plain.top;
const TRANSLATE = /translate\(0 (-?[\d.]+)\)/;

/** 設計基準舞台（1080 × 1920）；TALL = 393 × 852 手機（貼底組向下移 extraUnits） */
const DESIGN = fitStage(0, 0);
const TALL = fitStage(393, 852);

const renderColumn = (t: number, shown = true, measure = estimateTextWidth, fit = DESIGN) =>
    render(
        <StageContext.Provider value={fit}>
            <svg>
                <PausedColumn
                    layout={PHONE_LAYOUT}
                    source={SOURCE}
                    t={t}
                    shown={shown}
                    measure={measure}
                />
            </svg>
        </StageContext.Provider>,
    );
/** 捲咗幾多（transform 寫到一個小數位） */
const scrolled = (container: HTMLElement) =>
    0 -
    Number(
        TRANSLATE.exec(
            container.querySelector('[data-part="paused-rows"]')?.getAttribute('transform') ?? '',
        )?.[1] ?? 0,
    );
const style = (element: Element | null | undefined) => (element as SVGElement | null)?.style;

/* T-141（設計稿第 24 版補一 B ①②④；用戶 2026-12-04：「暫停時歌書歌詞：直排」） */
describe('PausedColumn', () => {
    it('should mark the line sung at the pause, bold and bright, and dim the others', () => {
        // 第 14 句（item 13）啱啱開始
        const { container } = renderColumn(5 + 13 * 3 + 0.5);
        const current = container.querySelector('[aria-current="true"]');
        expect(current?.textContent).toBe('歌詞佔位第 14 句');
        const now = current?.querySelector('text');
        expect(now).toHaveClass('booklet-paused-text--now');
        expect(style(now)?.fillOpacity).toBe('1');
        const other = container.querySelector('[data-column-item="0"] text');
        expect(style(other)?.fillOpacity).toBe('0.7');
        container.querySelectorAll('[data-part="lyrics-paused"] *').forEach((element) => {
            expect(element).not.toHaveAttribute('opacity');
        });
    });

    // 用戶 2026-12-04（review T-141 owner question，A）：「對正 play button 高度」= 唱緊嗰句對正碟心（弧線而家嗰句嘅高度）
    it('should open with the current line level with the disc centre', () => {
        const { container } = renderColumn(5 + 21 * 3 + 0.5);
        const rows = [...container.querySelectorAll('[data-column-row]')];
        const first = rows.findIndex((row) => row.closest('[aria-current="true"]'));
        expect(scrolled(container)).toBeCloseTo(
            PITCH * (first + 0.5) - (PHONE_LAYOUT.disc.y - plain.top),
            0,
        );
    });

    it('should open with the current line level with the disc centre on a tall phone', () => {
        const { container } = renderColumn(5 + 25 * 3 + 0.5, true, estimateTextWidth, TALL);
        const now = container.querySelector('[aria-current="true"] text');
        const centre = Number(now?.getAttribute('y')) - scrolled(container);
        expect(Math.abs(centre - (PHONE_LAYOUT.disc.y + TALL.extraUnits))).toBeLessThanOrEqual(1);
    });

    it('should open at the top before the first line and stop at the bottom', () => {
        expect(scrolled(renderColumn(1).container)).toBeCloseTo(0, 5);
        const { container } = renderColumn(500);
        const count = container.querySelectorAll('[data-column-row]').length;
        expect(scrolled(container)).toBeCloseTo(count * PITCH - ROOM, 0);
    });

    // ④：空行（同只有時間嘅行）= 一個空行
    it('should give each blank line one empty row', () => {
        const { container } = renderColumn(1);
        const blank = container.querySelector('[data-column-item="3"]');
        expect(blank?.querySelectorAll('text')).toHaveLength(0);
    });

    it('should be transparent while it is not shown (cross-fade)', () => {
        const { container } = renderColumn(20, false);
        container.querySelectorAll('[data-part="lyrics-paused"] text').forEach((text) => {
            expect(style(text)?.fillOpacity).toBe('0');
        });
    });

    // S-351（P7、P8）：唔顯示（淡入前、淡走緊）= 唔收事件、讀屏唔讀、Tab 唔入
    it('should take no events, stay unread and out of the tab order while it is not shown', () => {
        const root = renderColumn(20, false).container.querySelector('[data-part="lyrics-paused"]');
        expect(root).toHaveAttribute('aria-hidden', 'true');
        expect(root).toHaveAttribute('pointer-events', 'none');
        expect(root).toHaveAttribute('tabindex', '-1');
    });

    it('should take events and be reachable while it is shown', () => {
        const root = renderColumn(20).container.querySelector('[data-part="lyrics-paused"]');
        expect(root).not.toHaveAttribute('aria-hidden');
        expect(root).not.toHaveAttribute('pointer-events');
        expect(root).toHaveAttribute('tabindex', '0');
    });

    // Plan T-141 A10：直排層 role="list"，每句一項（長句幾列都係一項），而家嗰句 aria-current；空行唔讀
    it('should be a scrollable list with one item per sung line for screen readers', () => {
        const { getByRole, getAllByRole } = renderColumn(5 + 13 * 3 + 0.5);
        expect(getByRole('list', { name: '歌詞' })).toHaveAttribute('tabindex', '0');
        const items = getAllByRole('listitem');
        expect(items).toHaveLength(LINES.filter((line) => line.text !== '').length);
        expect(items.filter((item) => item.getAttribute('aria-current') === 'true')).toEqual([
            getAllByRole('listitem', { current: true })[0],
        ]);
        expect(getAllByRole('listitem', { current: true })[0]?.textContent).toBe(
            '歌詞佔位第 14 句',
        );
    });

    // Technical Spec CR-018 補一：每列用 700 量（粗嗰句唔會出界，斷行唔會因為加粗而郁）
    it('should measure every row at the bold weight', () => {
        const measure = vi.fn(estimateTextWidth);
        renderColumn(20, true, measure);
        expect(measure).toHaveBeenCalled();
        measure.mock.calls.forEach(([, font]) => expect(font).toMatchObject({ weight: 700 }));
    });
});
