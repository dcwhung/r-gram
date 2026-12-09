import { render } from '@testing-library/react';
import type { HeldTrackRow, TrackColumnView } from '../../app/heldTracksView';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth, type TextMeasure } from '../../utils/textMeasure';
import { HeldTrackList } from './HeldTrackList';
import { heldTitleX } from './useShownTitles';

const COLUMN = PHONE_LAYOUT.heldTracks;
const TITLE_X = heldTitleX(PHONE_LAYOUT);
const TITLE_FONT = { family: 'mixed', size: COLUMN.size, weight: 500, spacing: 0 } as const;

const row = (title: string, note: string | null): HeldTrackRow => ({
    id: `singles-${title}`,
    no: 4,
    number: '04',
    title,
    playable: true,
    note,
});

const held = (rows: readonly HeldTrackRow[]): TrackColumnView => ({
    albumId: 'singles',
    accent: '#77777a',
    rows,
    emptyText: '尚未有歌曲',
    dialOpen: false,
});

const renderNotes = (rows: readonly HeldTrackRow[], measure: TextMeasure = estimateTextWidth) => {
    const { container } = render(
        <svg>
            <HeldTrackList
                layout={PHONE_LAYOUT}
                held={held(rows)}
                albumTitle="單曲"
                measure={measure}
            />
        </svg>,
    );
    return [...container.querySelectorAll('[data-part="held-note"]')];
};

/* T-159（Functional Spec D201；設計稿第 26 版補一 COLUMN_NOTE、trackPanel()）：歌單欄嘅單曲簡介 */
describe('HeldTrackList single note', () => {
    it('should follow the title on the same row, smaller and fainter, after the gap', () => {
        const [note] = renderNotes([row('心照一生', '電影主題曲')]);
        expect(note).toHaveTextContent('電影主題曲');
        expect(note).toHaveAttribute('font-size', '22');
        // U-37：唔用 opacity（WebKit 會開一層透明層，iPhone 見到直線；T-118 規則），用 fill-opacity 同 stroke-opacity
        expect(note).not.toHaveAttribute('opacity');
        expect(note).toHaveAttribute('fill-opacity', '0.55');
        expect(note).toHaveAttribute('stroke-opacity', '0.55');
        const titleWidth = estimateTextWidth('心照一生', TITLE_FONT);
        expect(Number(note?.getAttribute('x'))).toBeCloseTo(TITLE_X + titleWidth + 16, 1);
        const title = note?.parentElement?.querySelector('[data-part="held-title"]');
        expect(note).toHaveAttribute('y', title?.getAttribute('y') ?? '');
    });

    // D179：同歌名一樣嘅白邊
    it('should carry the same halo as the title', () => {
        const [note] = renderNotes([row('心照一生', '電影主題曲')]);
        expect(note?.getAttribute('stroke')).toMatch(/-halo\)$/);
        expect(note).toHaveAttribute('paint-order', 'stroke');
    });

    it('should cut a long note with an ellipsis inside the column', () => {
        const [note] = renderNotes([row('心照一生', '一'.repeat(40))]);
        const text = note?.textContent ?? '';
        expect(text.endsWith('…')).toBe(true);
        const width = estimateTextWidth(text, {
            family: 'mixed',
            size: 22,
            weight: 400,
            spacing: 1,
        });
        expect(Number(note?.getAttribute('x')) + width).toBeLessThanOrEqual(COLUMN.right);
    });

    // 剩位唔夠三個字就唔出
    it('should leave the note out when fewer than three characters fit after the title', () => {
        const notes = renderNotes([row('一二三四五六七八九十一二三四', '電影主題曲')]);
        expect(notes).toHaveLength(0);
    });

    it('should draw no note for songs without one', () => {
        expect(renderNotes([row('我永遠記得', null)])).toHaveLength(0);
    });
});

/*
 * U-37（2026-12-09）：單曲播緊、轉碟返去單曲碟（碟喺下面轉）時，iPhone 見到行感應範圍右邊（right + rowReach）
 * 一條直線。每行入面加一個透明、唔接受 pointer 嘅長方形撐到舞台邊（同 U-34 嘅 ColumnSpan 一樣），範圍邊就去咗畫面外
 */
describe('HeldTrackList row span', () => {
    it('should stretch every row to the stage edge without taking pointer events', () => {
        const { container } = render(
            <svg>
                <HeldTrackList
                    layout={PHONE_LAYOUT}
                    held={held([row('心照一生', '電影主題曲'), row('天光了', null)])}
                    albumTitle="單曲"
                    measure={estimateTextWidth}
                />
            </svg>,
        );
        const rows = [...container.querySelectorAll('.held-row')];
        expect(rows).toHaveLength(2);
        rows.forEach((rowElement) => {
            const span = rowElement.querySelector('[data-part="held-row-span"]');
            expect(span).toHaveAttribute('x', '0');
            expect(span).toHaveAttribute('width', String(DESIGN_WIDTH));
            expect(span).toHaveAttribute('pointer-events', 'none');
            expect(span).toHaveAttribute('fill', 'transparent');
        });
    });
});
