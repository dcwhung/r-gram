import { render } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { SvgDefs } from '../metal/SvgDefs';
import { ratio } from '../svgNumber';
import { Tv } from './Tv';

const GREY_ALBUM_GLOW = 'hsl(146 95% 52%)';
const K = tvSkinK(PHONE_LAYOUT.tv.w);

const view = (overrides: Partial<TvView> = {}): TvView => ({
    phase: 'open',
    title: 'Room 1',
    accent: '#c8442b',
    glow: '#ff8a6a',
    active: 'play',
    progress: 0.25,
    timeText: '0:07',
    failed: false,
    video: document.createElement('video'),
    volume: 1,
    muted: false,
    volumeSupported: true,
    positionSec: 7,
    durationSec: 200,
    ...overrides,
});

const handlers = () => ({
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onStop: vi.fn(),
    onVolume: vi.fn(),
    onToggleMute: vi.fn(),
    onSeekBy: vi.fn(),
    onSeekTo: vi.fn(),
});

const renderTv = (tv: TvView = view()) => {
    const { container } = render(<Tv layout={PHONE_LAYOUT} tv={tv} handlers={handlers()} />);
    const all = (selector: string) => [...container.querySelectorAll(selector)];
    const one = (selector: string) => container.querySelector(selector);
    return { container, all, one };
};

/** `translate(x y)` 嘅兩個數 */
const translateOf = (element: Element): [number, number] => {
    const [, x = 'NaN', y = 'NaN'] =
        /translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(element.getAttribute('transform') ?? '') ?? [];
    return [Number(x), Number(y)];
};

/* CR-019 D174（T-148）：擬真 MV 電視 */
describe('Tv realistic skin', () => {
    it('should draw the TV in the preview px of the mockup, scaled by k', () => {
        const { one } = renderTv();
        expect(one('[data-part="tv-shell-skin"]')).toHaveAttribute(
            'transform',
            `scale(${ratio(K)})`,
        );
    });

    it('should brush the casing and recess the black front panel', () => {
        const { one, all } = renderTv();
        expect(
            all('[data-part="tv-shell"]').some((shell) =>
                shell.closest('[fill="url(#rg-tv-shell-brush)"]'),
            ),
        ).toBe(true);
        expect(one('[data-part="tv-front"] [fill="url(#rg-tv-front)"]')).not.toBeNull();
        expect(all('[data-part="tv-front"] [filter*="rsi-"]').length).toBeGreaterThanOrEqual(4);
    });

    // S-651（光源右上）：電視嘅落影全部落左下
    it('should cast every TV shadow to the bottom left', () => {
        const { all } = renderTv();
        const shadows = all('[data-part="tv-shadow"]');
        expect(shadows.length).toBeGreaterThan(0);
        shadows.forEach((shadow) => {
            const [x, y] = translateOf(shadow);
            expect(x).toBeLessThanOrEqual(0);
            expect(y).toBeGreaterThanOrEqual(0);
        });
        // 圓形落影（旋鈕、掣）：以零件中心做原點
        const drops = all('[data-part="tv-set"] [data-part="real-drop"]');
        expect(drops.length).toBeGreaterThan(0);
        drops.forEach((drop) => {
            expect(Number(drop.getAttribute('cx'))).toBeLessThan(0);
            expect(Number(drop.getAttribute('cy'))).toBeGreaterThan(0);
        });
    });

    it('should not use the old lathe metal anywhere on the TV', () => {
        const { all } = renderTv();
        expect(all('[data-part="tv-set"] use[href="#rg-lathe"]')).toEqual([]);
        expect(all('[data-part="tv-set"] use[href="#rt-knurl"]')).toHaveLength(2);
        expect(all('[data-part="tv-set"] use[href="#rt-alu"]').length).toBeGreaterThanOrEqual(5);
    });

    // C9：外殼（玻璃）用 SVG clipPath，唔用 CSS clip-path: path()
    it('should clip the glass with an SVG clipPath in a layer above the video', () => {
        const { one, container } = renderTv();
        const clip = one('clipPath#rg-tv-glass-clip path');
        expect(clip?.getAttribute('d')).toMatch(/^M26 5\.5C/);
        expect(one('[clip-path="url(#rg-tv-glass-clip)"]')).not.toBeNull();
        const over = one('.tv-svg--over');
        const screen = one('[data-part="tv-screen"]');
        expect(over).not.toBeNull();
        expect(screen?.compareDocumentPosition(over as Node)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(container.innerHTML).not.toMatch(/clip-path:\s*path/);
    });

    it('should stand on conic feet and raise a three-section antenna', () => {
        const { all, one } = renderTv();
        expect(all('[data-part="tv-leg"] [clip-path="url(#rg-tv-leg-clip)"]')).toHaveLength(2);
        expect(all('[data-part="tv-leg"] [transform*="skewX"]')).toHaveLength(2);
        expect(one('.tv-antenna')).not.toBeNull();
    });

    // D180：灰色專輯著燈 = 預設綠；指示燈、著燈嗰粒掣嘅光圈同 icon 一律跟 view.glow
    it.each(['#ff8a6a', GREY_ALBUM_GLOW])(
        'should light the LED and the active button in %s',
        (glow) => {
            const { one, all } = renderTv(view({ glow, active: 'pause' }));
            expect(all(`[data-part="tv-led"] [fill="${glow}"]`).length).toBeGreaterThanOrEqual(2);
            const pause = one('[data-part="tv-pause"]');
            expect(pause?.querySelector('[data-part="tv-button-icon"]')).toHaveAttribute(
                'fill',
                glow,
            );
            expect(pause?.querySelector(`circle[stroke="${glow}"]`)).not.toBeNull();
            const play = one('[data-part="tv-play"]');
            expect(play?.querySelector(`[stroke="${glow}"]`)).toBeNull();
            expect(play?.querySelector('[data-part="tv-button-icon"]')).not.toHaveAttribute(
                'fill',
                glow,
            );
        },
    );

    it('should sink the button faces and engrave the icons', () => {
        const { all } = renderTv();
        expect(all('[data-part="tv-stop"] circle[stroke="url(#rs-sunk)"]')).toHaveLength(1);
        expect(
            all('[data-part="tv-stop"] path, [data-part="tv-stop"] rect[rx=".9"]').length,
        ).toBeGreaterThan(0);
    });

    it('should engrave the strip text with a white copy that screen readers skip', () => {
        const { one, all } = renderTv();
        const echo = one('.tv-emboss');
        expect(echo).toHaveAttribute('aria-hidden', 'true');
        expect(echo?.querySelector('[data-part]')).toBeNull();
        expect(all('[data-part="tv-title"]')).toHaveLength(1);
    });

    it('should draw the scanlines at the pitch of the mockup', () => {
        const { one } = renderTv();
        const style = (one('[data-part="tv-screen"]') as HTMLElement).style;
        expect(Number(style.getPropertyValue('--tv-scan-pitch'))).toBeCloseTo(2 * K, 3);
        expect(Number(style.getPropertyValue('--tv-scan-line'))).toBeCloseTo(0.7 * K, 3);
    });
});

/* 電視自己嘅漸層喺共用 defs（rg-tv-*），冇重複 id（S-659） */
describe('SvgDefs with the TV skin', () => {
    it('should define the TV gradients once, all under rg-tv-*', () => {
        const { container } = render(
            <svg>
                <SvgDefs />
            </svg>,
        );
        const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id);
        expect(new Set(ids).size).toBe(ids.length);
        const tv = ids.filter((id) => id.includes('-tv-'));
        ['rg-tv-shell', 'rg-tv-shell-brush', 'rg-tv-bezel', 'rg-tv-dial', 'rg-tv-leg-clip'].forEach(
            (id) => expect(tv).toContain(id),
        );
        tv.forEach((id) => expect(id.startsWith('rg-tv-')).toBe(true));
    });
});
