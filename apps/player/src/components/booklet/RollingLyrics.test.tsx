import type { LyricLine } from '@r-gram/catalog';
import { act, render } from '@testing-library/react';
import { PlaybackClock } from '../../lyrics/PlaybackClock';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth } from '../../utils/textMeasure';
import { RollingLyrics } from './RollingLyrics';

/** 佔位文字，唔係真歌詞 */
const PH = (count: number) => '歌詞佔位文字'.repeat(40).slice(0, count);
const at = (seconds: number, text: string): LyricLine => ({ t: seconds * 1000, text });
const LINES = [at(6, PH(6)), at(9, PH(7)), at(12, PH(40)), at(18, PH(5))];
const FRAME_ROUND = /a(\d+(?:\.\d+)?) /;

const renderRoll = (clock: { t: number }, playing = true, durationSec: number | null = 60) =>
    render(
        <PlaybackClock.Provider value={() => clock.t}>
            <svg>
                <RollingLyrics
                    layout={PHONE_LAYOUT}
                    lines={LINES}
                    measure={estimateTextWidth}
                    playing={playing}
                    durationSec={durationSec}
                    positionSec={clock.t}
                    reduced={false}
                />
            </svg>
        </PlaybackClock.Provider>,
    );

const line = (container: HTMLElement, index: number) =>
    container.querySelector<SVGGElement>(`[data-roll-line="${index}"]`);
const part = (container: HTMLElement, index: number, name: 'strong' | 'plain') =>
    line(container, index)?.querySelector(`[data-roll-part="${name}"]`);

/* T-135（CR-016 D149–D152；設計稿第 23 版「歌詞連續捲動」） */
describe('RollingLyrics', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should put the line being sung in the frame, bold and bright, as soon as it mounts', () => {
        const { container } = renderRoll({ t: 9 });
        expect(line(container, 1)).toHaveAttribute('aria-current', 'true');
        expect(part(container, 1, 'strong')).toHaveAttribute('fill-opacity', '1');
        expect(part(container, 1, 'plain')).toHaveAttribute('fill-opacity', '0');
        expect(line(container, 1)).toHaveAttribute('transform', `translate(${-556} 0) scale(1)`);
        expect(container.querySelector('[data-part="booklet-frame"]')).not.toBeNull();
    });

    // T-133：淡色、粗幼交替全部用 fill-opacity；文字層冇 opacity（WebKit 會剪中文字頂）
    it('should never set opacity on the lyric layers', () => {
        const { container } = renderRoll({ t: 10.5 });
        const layers = container.querySelectorAll('[data-part="lyrics-roll"] *');
        layers.forEach((element) => {
            expect(element).not.toHaveAttribute('opacity');
            expect((element as SVGElement).style.opacity).toBe('');
        });
    });

    // WebKit 將有 mask 嘅組剪到入面內容嘅框：墊一個透明嘅全範圍長方形，令個框唔會淨係得 Latin 字體嘅高度
    it('should give the masked group a transparent extent rect', () => {
        const { container } = renderRoll({ t: 9 });
        const extent = container.querySelector('[data-part="roll-extent"]');
        expect(extent).toHaveAttribute('fill', 'transparent');
        expect(extent?.parentElement?.getAttribute('mask')).toMatch(/^url\(#/);
    });

    it('should keep the frame empty before the first line', () => {
        const { container } = renderRoll({ t: 0 });
        expect(container.querySelector('[aria-current="true"]')).toBeNull();
        expect(line(container, 0)?.getAttribute('transform')).toMatch(/^translate\(-[\d.]+ 88.9\)/);
    });

    it('should follow the clock frame by frame while playing', () => {
        const clock = { t: 9 };
        const { container } = renderRoll(clock);
        // 播緊：每格行 0.1 秒（唔係跳位）
        for (let frame = 0; frame < 15; frame += 1) {
            clock.t += 0.1;
            act(() => vi.advanceTimersByTime(17));
        }
        const strong = Number(part(container, 1, 'strong')?.getAttribute('fill-opacity'));
        expect(strong).toBeGreaterThan(0);
        expect(strong).toBeLessThan(1);
    });

    it('should grow the frame for a wrapped line in it', () => {
        const { container } = renderRoll({ t: 12 });
        const d = container.querySelector('[data-part="booklet-frame"]')?.getAttribute('d') ?? '';
        expect(Number(FRAME_ROUND.exec(d)?.[1])).toBeGreaterThan(
            PHONE_LAYOUT.booklet.frame.height / 2,
        );
        expect(part(container, 2, 'strong')?.querySelectorAll('text').length).toBeGreaterThan(1);
    });

    it('should name the lyrics for screen readers', () => {
        const { getByRole } = renderRoll({ t: 9 });
        expect(getByRole('group', { name: '歌詞' })).toBeInTheDocument();
    });
});
