import type { LyricsJson } from '@r-gram/catalog';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { BookletView } from '../../app/bookletView';
import { LYRICS_FETCH_TIMEOUT_MS } from '../../config/limits';
import { MOTION } from '../../config/motion';

/** 幾格畫面（連續捲動每格跟時鐘） */
const FRAMES_MS = 100;
import { PlaybackClock } from '../../lyrics/PlaybackClock';
import { fitStage } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
import { estimateTextWidth } from '../../utils/textMeasure';
import { BookletLyrics } from './BookletLyrics';

/** 佔位文字（設計稿 PH()），唔係真歌詞 */
const PH = (count: number) => '歌詞佔位文字'.repeat(20).slice(0, count);
const TIMED: LyricsJson = {
    synced: true,
    lines: [
        { t: 1000, text: `${PH(5)}一` },
        { t: 4000, text: `${PH(5)}二` },
        { t: 7000, text: '' },
        { t: 9000, text: `${PH(5)}三` },
    ],
};
/** 放唔晒一欄嘅有時間標記佔位歌詞（40 句、每 3 秒一句） */
const LONG_TIMED: LyricsJson = {
    synced: true,
    lines: Array.from({ length: 40 }, (_, at) => ({
        t: (5 + at * 3) * 1000,
        text: `歌詞佔位第 ${at + 1} 句`,
    })),
};
const PLAIN: LyricsJson = {
    synced: false,
    lines: Array.from({ length: 40 }, (_, i) => ({ text: i % 5 === 4 ? '' : `${PH(8)}${i}` })),
};

/** 每個測試用自己嘅網址（攞到嘅歌詞會記喺記憶體） */
let serial = 0;
const nextUrl = () => {
    serial += 1;
    return `https://api.example/catalog/v1/lyrics/${String(serial).padStart(16, '0')}.json`;
};
const booklet = (lyricsUrl: string | null, trackId = 'komorebi-01'): BookletView => ({
    trackId,
    title: '佔位歌名',
    credits: null,
    lyricsUrl,
});
const serve = (body: unknown, status = 200) =>
    vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status }))),
    );

const tree = (
    view: BookletView,
    clock = () => 0,
    playing = false,
    paused = false,
    positionSec = 0,
) => (
    <StageContext.Provider value={fitStage(0, 0)}>
        <PlaybackClock.Provider value={clock}>
            <svg>
                <BookletLyrics
                    layout={PHONE_LAYOUT}
                    booklet={view}
                    measure={estimateTextWidth}
                    playing={playing}
                    paused={paused}
                    positionSec={positionSec}
                />
            </svg>
        </PlaybackClock.Provider>
    </StageContext.Provider>
);
const renderLyrics = (view: BookletView, clock = () => 0, playing = false, paused = false) =>
    render(tree(view, clock, playing, paused));

/** 等 fetch 同 JSON 讀完 */
const settle = () => act(async () => {});
/** 而家嗰句讀屏讀到嘅字（連續捲動每句有粗幼兩份，其中一份 aria-hidden） */
const focusText = () => {
    const current = document.querySelector('[aria-current="true"]');
    if (!current) return undefined;
    const texts = [...current.querySelectorAll('text')];
    return texts
        .filter((text) => !text.closest('[aria-hidden="true"]'))
        .map((text) => text.textContent)
        .join('');
};
/** 直排捲咗幾多（設計單位） */
const scrolledOf = (container: HTMLElement) =>
    -Number(
        /translate\(0 (-?[\d.]+)\)/.exec(
            container.querySelector('[data-part="paused-rows"]')?.getAttribute('transform') ?? '',
        )?.[1] ?? 0,
    ) || 0;
const reduceMotion = () =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: true })),
    );

/* T-082：設計稿第 17、18 版歌書歌詞；Functional Spec D22、D32、D38 */
describe('BookletLyrics', () => {
    it('should follow the song on the arc for timed lyrics', async () => {
        serve(TIMED);
        renderLyrics(booklet(nextUrl()), () => 4.5);
        await settle();
        expect(screen.getByRole('group', { name: '歌詞' })).toBeInTheDocument();
        expect(focusText()).toBe(`${PH(5)}二`);
    });

    it('should move to the next line on its own while playing', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        let now = 1.2;
        renderLyrics(booklet(nextUrl()), () => now, true);
        await act(() => vi.advanceTimersByTimeAsync(0));
        expect(focusText()).toBe(`${PH(5)}一`);
        now = 4.1;
        await act(() => vi.advanceTimersByTimeAsync(FRAMES_MS));
        expect(focusText()).toBe(`${PH(5)}二`);
        vi.useRealTimers();
    });

    /* T-135（CR-016）：有時間標記嘅歌詞連續捲動；減少動態效果 = 照舊每句即時換（TimedLyrics） */
    it('should roll timed lyrics continuously when motion is allowed', async () => {
        serve(TIMED);
        const { container } = renderLyrics(booklet(nextUrl()), () => 4.5);
        await settle();
        expect(container.querySelector('[data-part="lyrics-roll"]')).not.toBeNull();
        expect(container.querySelector('[data-part="lyrics-timed"]')).toBeNull();
    });

    // 設計稿第 23 版補二：減少動態效果 = 同一個排法，但每個有時間嘅行即時跳到框正中（唔捲）
    it('should jump from timed row to timed row with reduced motion', async () => {
        reduceMotion();
        serve(TIMED);
        // T-141：暫停 = 直排；呢度講播緊嘅弧線
        const { container } = renderLyrics(booklet(nextUrl()), () => 5.5, true);
        await settle();
        expect(container.querySelector('[data-part="lyrics-roll"]')).not.toBeNull();
        const current = container.querySelector('[aria-current="true"] [data-roll-row="0"]');
        expect(focusText()).toBe(`${PH(5)}二`);
        expect(current).toHaveAttribute('transform', 'translate(-556 0) scale(1)');
    });

    // 空白行 = 間奏：唔 highlight 任何一行（設計稿第 23 版補四：冇 highlight 框）
    it('should highlight nothing on a timestamp-only row with reduced motion', async () => {
        reduceMotion();
        serve(TIMED);
        renderLyrics(booklet(nextUrl()), () => 7.5, true);
        await settle();
        expect(focusText()).toBeUndefined();
        expect(document.querySelector('[data-part="booklet-frame"]')).toBeNull();
    });

    // T-135（用戶 2026-12-03 第二次決定）：空白行喺弧線上佔一格空位；佢嘅時間到就對正框（框入面冇句）
    it('should give a blank line an empty row and centre it at its time while rolling', async () => {
        serve(TIMED);
        renderLyrics(booklet(nextUrl()), () => 7, true);
        await settle();
        expect(focusText()).toBeUndefined();
        const rows = document.querySelectorAll('[data-roll-line]');
        expect(rows).toHaveLength(4);
        expect(rows[2]?.querySelectorAll('text')).toHaveLength(0);
        // T-138：空白格都係一格（一個冇字嘅列）
        expect(rows[2]?.querySelector('[data-roll-row="0"]')).toHaveAttribute(
            'transform',
            'translate(-556 0) scale(1)',
        );
    });

    it('should show plain lyrics as one scrolling column without a frame', async () => {
        serve(PLAIN);
        const { container } = renderLyrics(booklet(nextUrl()));
        await settle();
        const column = screen.getByRole('document', { name: '歌詞' });
        expect(column).toHaveAttribute('tabindex', '0');
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
        expect(container.querySelectorAll('.booklet-plain-text')).toHaveLength(32);
        const rows = column.querySelector('[transform^="translate(0 "]');
        expect(rows).toHaveAttribute('transform', 'translate(0 0)');
        fireEvent.keyDown(column, { key: 'End' });
        expect(rows?.getAttribute('transform')).not.toBe('translate(0 0)');
    });

    /*
     * 設計稿第 23 版補四（用戶 2026-12-03）：歌書冇 highlight 框（T-134 嘅「歌詞到咗先出框」唔再需要）。
     * 攞緊：乜都唔畫；攞到有時間標記 = 歌詞出（同之前一樣嘅開場）；任何時候都冇框
     */
    it('should draw nothing while the lyrics are on their way', () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => new Promise<Response>(() => {})),
        );
        const { container } = renderLyrics(booklet(nextUrl()));
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
        expect(container.querySelector('.booklet-lyrics-notice')).toBeNull();
        expect(container.querySelector('.lyric-text')).toBeNull();
    });

    /** fetch 等測試話幾時答 */
    const answerLater = () => {
        let answer: (body: unknown) => void = () => {};
        vi.stubGlobal(
            'fetch',
            vi.fn(
                () =>
                    new Promise<Response>((resolve) => {
                        answer = (body) => resolve(new Response(JSON.stringify(body)));
                    }),
            ),
        );
        return (body: unknown) => answer(body);
    };

    it('should draw the timed lines without a frame once they have arrived', async () => {
        const answer = answerLater();
        const { container } = renderLyrics(booklet(nextUrl()), () => 4.5);
        await settle();
        expect(container.querySelector('.lyric-text')).toBeNull();
        answer(TIMED);
        await settle();
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
        expect(focusText()).toBe(`${PH(5)}二`);
    });

    it('should never draw the frame for plain lyrics, before or after they arrive', async () => {
        const answer = answerLater();
        const { container } = renderLyrics(booklet(nextUrl()));
        await settle();
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
        answer(PLAIN);
        await settle();
        expect(screen.getByRole('document', { name: '歌詞' })).toBeInTheDocument();
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
    });

    // 同一個 session 已經攞過（記喺記憶體）：即刻有歌詞，唔使等；冇框
    it('should draw timed lyrics already loaded at once, without a frame', async () => {
        serve(TIMED);
        const url = nextUrl();
        const first = renderLyrics(booklet(url));
        await settle();
        first.unmount();
        const { container } = renderLyrics(booklet(url), () => 4.5);
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
        expect(focusText()).toBe(`${PH(5)}二`);
    });

    it.each([
        ['the track has no lyrics', null, '尚未有歌詞'],
        ['every line is blank', { synced: false, lines: [{ text: ' ' }] }, '尚未有歌詞'],
        ['the file cannot be read', 'broken', '未能載入歌詞'],
    ])('should say so without a frame when %s', async (_case, body, notice) => {
        if (body === 'broken') serve({}, 500);
        else if (body) serve(body);
        const { container } = renderLyrics(booklet(body === null ? null : nextUrl()));
        await settle();
        expect(screen.getByText(notice)).toHaveClass('booklet-lyrics-notice');
        // 冇歌詞、攞唔到 = 冇框（提示照喺原位）
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
    });

    // 慢網絡：等夠 LYRICS_FETCH_TIMEOUT_MS 就當攞唔到
    it('should give up on a slow network', async () => {
        vi.useFakeTimers();
        vi.stubGlobal(
            'fetch',
            vi.fn(
                (_url: string, init: RequestInit) =>
                    new Promise<Response>((_resolve, reject) =>
                        init.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
                    ),
            ),
        );
        renderLyrics(booklet(nextUrl()));
        await act(() => vi.advanceTimersByTimeAsync(LYRICS_FETCH_TIMEOUT_MS));
        expect(screen.getByText('未能載入歌詞')).toBeInTheDocument();
        vi.useRealTimers();
    });

    // 同一份歌詞再開唔再攞
    it('should not fetch the same lyrics twice', async () => {
        serve(PLAIN);
        const url = nextUrl();
        const first = renderLyrics(booklet(url));
        await settle();
        first.unmount();
        renderLyrics(booklet(url));
        expect(screen.getByRole('document', { name: '歌詞' })).toBeInTheDocument();
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    // review S-274（M12）：攞唔到唔記低：下次打開歌書再攞
    it('should try again on the next open after a failed load', async () => {
        const url = nextUrl();
        serve({}, 500);
        const first = renderLyrics(booklet(url));
        await settle();
        expect(screen.getByText('未能載入歌詞')).toBeInTheDocument();
        first.unmount();
        serve(PLAIN);
        renderLyrics(booklet(url));
        await settle();
        expect(screen.getByRole('document', { name: '歌詞' })).toBeInTheDocument();
    });

    // review S-274（M13）：換咗歌，舊嗰首遲到嘅結果唔可以蓋過新嗰首
    it('should ignore a late answer for the track that was left', async () => {
        const oldUrl = nextUrl();
        let answerOld: (response: Response) => void = () => {};
        vi.stubGlobal(
            'fetch',
            vi.fn((url: string) =>
                url === oldUrl
                    ? new Promise<Response>((resolve) => {
                          answerOld = resolve;
                      })
                    : Promise.resolve(new Response('{}', { status: 500 })),
            ),
        );
        const { rerender } = renderLyrics(booklet(oldUrl, 'komorebi-01'));
        rerender(tree(booklet(nextUrl(), 'komorebi-02')));
        await settle();
        expect(screen.getByText('未能載入歌詞')).toBeInTheDocument();
        answerOld(new Response(JSON.stringify(TIMED)));
        await settle();
        expect(screen.getByText('未能載入歌詞')).toBeInTheDocument();
    });

    // review S-275（M36）：開住時換歌，歌詞由頭排（決定 11：新嘅一組行、新嘅框線，純文字欄返去頂）
    it('should start the lyrics afresh when the track changes while open', async () => {
        serve(TIMED);
        const url = nextUrl();
        const { container, rerender } = renderLyrics(booklet(url, 'komorebi-01'), () => 4.5);
        await settle();
        const before = container.querySelector('[data-part="lyrics-roll"]');
        expect(before).not.toBeNull();
        rerender(tree(booklet(url, 'komorebi-02'), () => 4.5));
        expect(container.querySelector('[data-part="lyrics-roll"]')).not.toBe(before);
        serve(PLAIN);
        const plainUrl = nextUrl();
        rerender(tree(booklet(plainUrl, 'komorebi-03')));
        await settle();
        fireEvent.keyDown(screen.getByRole('document', { name: '歌詞' }), { key: 'End' });
        rerender(tree(booklet(plainUrl, 'komorebi-04')));
        const rows = screen.getByRole('document').querySelector('[transform^="translate(0 "]');
        expect(rows).toHaveAttribute('transform', 'translate(0 0)');
    });
});

/*
 * T-141（設計稿第 24 版補一 B；用戶 2026-12-04：「暫停時歌書歌詞：直排」）：歌書開住而暫停 = 有時間標記嘅歌詞改做直身一欄；
 * 再播返去弧線。兩層交叉淡入淡出（chromeFadeMs），減少動態效果即時換
 */
describe('BookletLyrics while paused', () => {
    const column = (container: HTMLElement) =>
        container.querySelector('[data-part="lyrics-paused"]');
    const roll = (container: HTMLElement) => container.querySelector('[data-part="lyrics-roll"]');
    const fills = (container: HTMLElement) =>
        [...(column(container)?.querySelectorAll('text') ?? [])].map(
            (text) => (text as SVGElement).style.fillOpacity,
        );
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should show timed lyrics as a straight column while paused and hide the roll', async () => {
        serve(TIMED);
        const { container } = renderLyrics(booklet(nextUrl()), () => 4.5, false, true);
        await settle();
        expect(column(container)).not.toBeNull();
        expect(roll(container)).toHaveClass('lyrics-roll--hidden');
        expect(roll(container)).toHaveAttribute('aria-hidden', 'true');
        expect(focusText()).toBe(`${PH(5)}二`);
    });

    it('should show the roll without a column while playing', async () => {
        serve(TIMED);
        const { container } = renderLyrics(booklet(nextUrl()), () => 4.5, true);
        await settle();
        expect(column(container)).toBeNull();
        expect(roll(container)).not.toHaveClass('lyrics-roll--hidden');
        expect(roll(container)).not.toHaveAttribute('aria-hidden');
    });

    // ⑤：再播：直排淡走（chromeFadeMs）先拎走，弧線淡返出嚟
    it('should cross-fade back to the roll on resume', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const url = nextUrl();
        const { container, rerender } = renderLyrics(booklet(url), () => 4.5, false, true);
        await act(() => vi.advanceTimersByTimeAsync(0));
        rerender(tree(booklet(url), () => 4.5, true));
        expect(roll(container)).toHaveClass('lyrics-roll--showing');
        expect(fills(container).every((value) => value === '0')).toBe(true);
        await act(() => vi.advanceTimersByTimeAsync(MOTION.scene.chromeFadeMs));
        expect(column(container)).toBeNull();
        expect(roll(container)).not.toHaveClass('lyrics-roll--showing');
    });

    it('should fade the column in after a pause', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const url = nextUrl();
        const { container, rerender } = renderLyrics(booklet(url), () => 4.5, true);
        await act(() => vi.advanceTimersByTimeAsync(0));
        rerender(tree(booklet(url), () => 4.5, false, true));
        expect(fills(container).every((value) => value === '0')).toBe(true);
        await act(() => vi.advanceTimersByTimeAsync(FRAMES_MS));
        expect(fills(container)).toContain('1');
        expect(roll(container)).toHaveClass('lyrics-roll--hidden');
    });

    it('should swap at once with reduced motion', async () => {
        reduceMotion();
        serve(TIMED);
        const url = nextUrl();
        const { container, rerender } = renderLyrics(booklet(url), () => 4.5, true);
        await settle();
        rerender(tree(booklet(url), () => 4.5, false, true));
        expect(fills(container)).toContain('1');
        rerender(tree(booklet(url), () => 4.5, true));
        expect(column(container)).toBeNull();
        expect(roll(container)).not.toHaveClass('lyrics-roll--showing');
    });

    // PM（D168）：唱臂開場、播完嗰 3 秒（D99）唔係暫停：照舊弧線
    // S-351（P7、P8）：再播後淡走緊嘅直排：唔收事件、讀屏唔讀、Tab 唔入
    it('should leave the fading column out of reach on resume', async () => {
        vi.useFakeTimers();
        serve(TIMED);
        const url = nextUrl();
        const { container, rerender } = renderLyrics(booklet(url), () => 4.5, false, true);
        await act(() => vi.advanceTimersByTimeAsync(0));
        expect(column(container)).toHaveAttribute('tabindex', '0');
        rerender(tree(booklet(url), () => 4.5, true));
        expect(column(container)).toHaveAttribute('aria-hidden', 'true');
        expect(column(container)).toHaveAttribute('pointer-events', 'none');
        expect(column(container)).toHaveAttribute('tabindex', '-1');
    });

    // S-351（P9）：暫停時拉時間（store 秒數變）= 重新對正到新嗰句
    it('should centre the column again on a seek while paused', async () => {
        serve(LONG_TIMED);
        const url = nextUrl();
        const at = (line: number) => 5 + line * 3 + 0.5;
        const { container, rerender } = render(
            tree(booklet(url), () => at(2), false, true, Math.floor(at(2))),
        );
        await settle();
        expect(scrolledOf(container)).toBe(0);
        expect(focusText()).toBe('歌詞佔位第 3 句');
        rerender(tree(booklet(url), () => at(25), false, true, Math.floor(at(25))));
        expect(focusText()).toBe('歌詞佔位第 26 句');
        expect(scrolledOf(container)).toBeGreaterThan(0);
    });

    it('should keep the roll when it is neither playing nor paused', async () => {
        serve(TIMED);
        const { container } = renderLyrics(booklet(nextUrl()), () => 4.5, false, false);
        await settle();
        expect(column(container)).toBeNull();
        expect(roll(container)).not.toHaveClass('lyrics-roll--hidden');
    });

    it('should leave untimed lyrics alone while paused', async () => {
        serve(PLAIN);
        const { container } = renderLyrics(booklet(nextUrl()), () => 0, false, true);
        await settle();
        expect(column(container)).toBeNull();
        expect(container.querySelector('[data-part="lyrics-plain"]')).not.toBeNull();
    });
});
