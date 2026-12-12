import { render, waitFor } from '@testing-library/react';
import type { BookletView } from '../../app/bookletView';
import { PlaybackClock } from '../../lyrics/PlaybackClock';
import { fitStage } from '../../stage/fitStage';
import { SPLIT_BOOK } from '../../stage/layouts/duoSplit';
import { StageContext } from '../../stage/StageContext';
import { estimateTextWidth } from '../../utils/textMeasure';
import { Booklet } from './Booklet';

/** 每 3 秒一句、每句一列（短）：第 6 句（index 5）喺 18 秒入框 */
const LINE_GAP_MS = 3000;
const LINE_COUNT = 10;
const NOW_INDEX = 5;
const LYRICS = {
    synced: true,
    lines: Array.from({ length: LINE_COUNT }, (_, index) => ({
        t: (index + 1) * LINE_GAP_MS,
        text: `佔位${index}`,
    })),
};
const NOW_SEC = ((NOW_INDEX + 1) * LINE_GAP_MS) / 1000;

const BOOKLET: BookletView = {
    trackId: 'komorebi-07',
    title: '我永遠記得',
    credits: { composer: '甲', lyricist: '乙', arranger: '丙', producer: '丁' },
    lyricsUrl: 'https://media.example/lyrics/0123456789abcdef.json',
};

const renderSplitBooklet = (lowered: boolean) =>
    render(
        <StageContext.Provider value={fitStage(0, 0)}>
            <PlaybackClock.Provider value={() => NOW_SEC}>
                <svg>
                    <Booklet
                        layout={SPLIT_BOOK}
                        booklet={BOOKLET}
                        glow="#3ddc84"
                        measure={estimateTextWidth}
                        closing={false}
                        onClose={vi.fn()}
                        playing
                        durationSec={60}
                        positionSec={NOW_SEC}
                        creditsLowered={lowered}
                        veil={{ hole: false }}
                    />
                </svg>
            </PlaybackClock.Provider>
        </StageContext.Provider>,
    );

/** 第 index 句（一列）離框 index − NOW_INDEX 格 */
const rowOf = (container: HTMLElement, index: number) =>
    container.querySelector<SVGGElement>(`[data-roll-line="${index}"] [data-roll-row="0"]`);
const shown = (container: HTMLElement) =>
    Array.from({ length: LINE_COUNT }, (_, index) => index).filter(
        (index) => rowOf(container, index)?.getAttribute('visibility') !== 'hidden',
    );

beforeEach(() => {
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: true })),
    );
    vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(new Response(JSON.stringify(LYRICS)))),
    );
});
afterEach(() => vi.unstubAllGlobals());

/*
 * W-130（B-156；Duo 設計稿 SPLIT_BOOK.LYRIC_ROWS、LYRIC_FADE.farAbove）：打開・橫左屏歌書嘅有時間標記歌詞
 * 框上面 4 行、下面 3 行，上面第 4 行最淡 0.1；D203（曲詞編監落咗一行）上面只 3 行，唔撞「監」
 */
describe('Booklet on the split left pane (timed rows)', () => {
    it('should show four rows above and three below the frame', async () => {
        const { container } = renderSplitBooklet(false);
        await waitFor(() => expect(rowOf(container, 0)).not.toBeNull());
        expect(shown(container)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
        const farAbove = rowOf(container, 1)?.querySelector('[data-roll-part="plain"]');
        expect(farAbove).toHaveAttribute('fill-opacity', '0.1');
    });

    it('should show only three rows above under lowered credits (D203)', async () => {
        const { container } = renderSplitBooklet(true);
        await waitFor(() => expect(rowOf(container, 0)).not.toBeNull());
        expect(shown(container)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    });
});
