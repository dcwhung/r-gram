import type { LyricLine } from '@r-gram/catalog';
import { act, render } from '@testing-library/react';
import { PlaybackClock } from '../../lyrics/PlaybackClock';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth, type TextMeasure } from '../../utils/textMeasure';
import { RollingLyrics } from './RollingLyrics';

/** 佔位文字，唔係真歌詞 */
const PH = (count: number) => '歌詞佔位文字'.repeat(40).slice(0, count);
const at = (seconds: number, text: string): LyricLine => ({ t: seconds * 1000, text });
/** 第 3 句 40 個字：44 粗、行闊 425.6 = 每列 9 個字 → 5 列（格 2–6，中心 4） */
const LINES = [at(6, PH(6)), at(9, PH(7)), at(12, PH(40)), at(18, PH(5))];
const { arc, booklet } = PHONE_LAYOUT;
const TRANSLATE = /translate\(([-\d.]+) ([-\d.]+)\)/;

const renderRoll = (clock: { t: number }, measure: TextMeasure = estimateTextWidth) =>
    render(
        <PlaybackClock.Provider value={() => clock.t}>
            <svg>
                <RollingLyrics
                    layout={PHONE_LAYOUT}
                    lines={LINES}
                    measure={measure}
                    playing
                    durationSec={60}
                    positionSec={clock.t}
                    reduced={false}
                />
            </svg>
        </PlaybackClock.Provider>,
    );

const line = (container: HTMLElement, index: number) =>
    container.querySelector<SVGGElement>(`[data-roll-line="${index}"]`);
const row = (container: HTMLElement, index: number, at = 0) =>
    line(container, index)?.querySelector<SVGGElement>(`[data-roll-row="${at}"]`);
const part = (container: HTMLElement, index: number, name: 'strong' | 'plain', at = 0) =>
    row(container, index, at)?.querySelector(`[data-roll-part="${name}"]`);
/** 一列喺弧線上嘅角度（度；0 = 框，正 = 框下面） */
const angleOf = (element: Element | null | undefined) => {
    const match = TRANSLATE.exec(element?.getAttribute('transform') ?? '');
    return (Math.atan2(Number(match?.[2]), -Number(match?.[1])) * 180) / Math.PI;
};
const radiusOf = (element: Element | null | undefined) => {
    const match = TRANSLATE.exec(element?.getAttribute('transform') ?? '');
    return Math.hypot(Number(match?.[1]), Number(match?.[2]));
};

/* T-135（CR-016 D149–D152）、T-138（CR-017 D153–D155；設計稿第 23 版補三） */
describe('RollingLyrics', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should put the line being sung in the frame, bold and bright, as soon as it mounts', () => {
        const { container } = renderRoll({ t: 9 });
        expect(line(container, 1)).toHaveAttribute('aria-current', 'true');
        expect(part(container, 1, 'strong')).toHaveAttribute('fill-opacity', '1');
        expect(part(container, 1, 'plain')).toHaveAttribute('fill-opacity', '0');
        expect(row(container, 1)).toHaveAttribute('transform', `translate(${-arc.r} 0) scale(1)`);
    });

    // 設計稿第 23 版補四（用戶 2026-12-03）：冇 highlight 框；而家嗰句靠 44 粗、最光突出
    it('should draw no highlight frame', () => {
        const { container } = renderRoll({ t: 12 });
        expect(container.querySelector('[data-part="booklet-frame"]')).toBeNull();
        expect(container.querySelector('[data-part="lyrics-roll"] path')).toBeNull();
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

    // T-138（D155）：所有列喺行闊之內，唔使右邊淡出
    it('should have no right-edge fade mask', () => {
        const { container } = renderRoll({ t: 9 });
        expect(container.querySelector('mask')).toBeNull();
        expect(container.querySelector('[mask]')).toBeNull();
        // 冇任何會橫切文字嘅 clip（iPhone：長句喺壓碟高度上下被切）
        expect(container.querySelector('clipPath')).toBeNull();
        expect(container.querySelector('[clip-path]')).toBeNull();
    });

    it('should keep the frame empty before the first line', () => {
        const { container } = renderRoll({ t: 0 });
        expect(container.querySelector('[aria-current="true"]')).toBeNull();
        expect(row(container, 0)?.getAttribute('transform')).toMatch(/^translate\(-[\d.]+ 88.9\)/);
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

    // A1：用框入面嘅字（44 粗）量
    it('should measure every line bold at the in-frame size', () => {
        const measure = vi.fn(estimateTextWidth);
        renderRoll({ t: 9 }, measure);
        expect(measure).toHaveBeenCalled();
        measure.mock.calls.forEach(([, font]) =>
            expect(font).toMatchObject({
                family: 'mixed',
                size: booklet.lyrics.arc.now,
                weight: 700,
            }),
        );
    });

    // A2：長句每列一格，沿弧線相隔 stepDeg
    it('should put each row of a wrapped line on the arc', () => {
        const { container } = renderRoll({ t: 12 });
        const rows = line(container, 2)?.querySelectorAll('[data-roll-row]') ?? [];
        expect(rows).toHaveLength(5);
        [...rows].forEach((element, at) => {
            expect(radiusOf(element)).toBeCloseTo(arc.r, 0);
            expect(angleOf(element)).toBeCloseTo((at - 2) * arc.stepDeg, 1);
        });
    });

    // S-347（D1）：位置用格號（slot0）唔用項號：長句（格 2–6）後面嗰句喺格 7，t = 12 時離中心 4 三格
    it('should place the line after a wrapped line by its slot', () => {
        const { container } = renderRoll({ t: 12 });
        expect(angleOf(row(container, 3))).toBeCloseTo(3 * arc.stepDeg, 1);
    });

    // S-347（D4）：離中心超過 visibleSteps 格嘅列唔畫（t = 6 時第 4 句喺格 7）
    it('should hide rows more than visibleSteps slots away', () => {
        const { container } = renderRoll({ t: 6 });
        expect(row(container, 3)).toHaveAttribute('visibility', 'hidden');
        expect(row(container, 2, 4)).not.toHaveAttribute('visibility');
    });

    // S-347（D7）：打開嗰陣每列由中心沿弧線轉出嚟幾多度（--spread）都用格號
    it('should spread each row from the centre by its slot when the booklet opens', () => {
        const { container } = renderRoll({ t: 12 });
        const spread = (element: Element | null | undefined) =>
            (element?.closest('.booklet-line') as SVGElement | null)?.style.getPropertyValue(
                '--spread',
            );
        // 9.2° × 3、× −2
        expect(spread(row(container, 3))).toBe('27.6deg');
        expect(spread(row(container, 2, 0))).toBe('-18.4deg');
    });

    // D155：框外嘅長句都係分列（32 幼、淡），唔係一列
    it('should keep a wrapped line in rows outside the frame', () => {
        const { container } = renderRoll({ t: 9 });
        expect(line(container, 2)?.querySelectorAll('[data-roll-row]')).toHaveLength(5);
        expect(angleOf(row(container, 2, 0))).toBeCloseTo(arc.stepDeg, 1);
        expect(Number(part(container, 2, 'strong')?.getAttribute('fill-opacity'))).toBe(0);
    });

    it('should read a wrapped line once, row by row', () => {
        const { container } = renderRoll({ t: 12 });
        const texts = [...(line(container, 2)?.querySelectorAll('text') ?? [])].filter(
            (text) => !text.closest('[aria-hidden="true"]'),
        );
        expect(texts.map((text) => text.textContent).join('')).toBe(PH(40));
    });

    it('should name the lyrics for screen readers', () => {
        const { getByRole } = renderRoll({ t: 9 });
        expect(getByRole('group', { name: '歌詞' })).toBeInTheDocument();
    });
});
