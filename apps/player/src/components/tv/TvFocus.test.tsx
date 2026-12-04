import { render } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { Tv } from './Tv';

const view: TvView = {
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
};

const handlers = {
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onStop: vi.fn(),
    onVolume: vi.fn(),
    onToggleMute: vi.fn(),
    onSeekBy: vi.fn(),
    onSeekTo: vi.fn(),
};

const renderTv = () => render(<Tv layout={PHONE_LAYOUT} tv={view} handlers={handlers} />).container;

/** ▶ ❚❚ ■、音量、快轉旋鈕：電視入面每樣 Tab 得到嘅嘢（tv.css 嘅 focus 圈靠 class + data-focus-ring） */
const CONTROLS = [
    ['tv-play', 'tv-button'],
    ['tv-pause', 'tv-button'],
    ['tv-stop', 'tv-button'],
    ['tv-volume', 'tv-knob'],
    ['tv-seek', 'tv-knob'],
] as const;

/*
 * 用戶回報（桌面 Chrome）：㩒完／拖完電視掣同旋鈕出現瀏覽器預設嘅藍色長方框。
 * 同金屬掣一樣：冇 outline，鍵盤 focus 喺感應範圍畫 SVG 圈（tv.css `[data-focus-ring]`）
 */
describe('Tv focus ring', () => {
    it.each(CONTROLS)('should give %s one hit shape to ring for keyboard focus', (part, kind) => {
        const control = renderTv().querySelector(`[data-part="${part}"]`);
        expect(control).toHaveClass(kind);
        expect(control?.querySelectorAll('[data-focus-ring]')).toHaveLength(1);
    });

    it('should not have any other focusable part in the TV', () => {
        const tv = renderTv().querySelector('[data-part="tv"]');
        const focusable = [...(tv?.querySelectorAll('[tabindex]') ?? [])];
        const parts = focusable.map((element) => element.getAttribute('data-part'));
        expect(parts).toEqual(CONTROLS.map(([part]) => part).sort((a, b) => order(a) - order(b)));
        focusable.forEach((element) => expect(element.matches('.tv-button, .tv-knob')).toBe(true));
    });

    it('should take the opening focus on the TV itself, which draws no ring (tv.css .tv)', () => {
        renderTv();
        expect(document.activeElement).toHaveClass('tv');
        expect(document.activeElement).toHaveAttribute('tabindex', '-1');
    });
});

/** 文件次序：旋鈕（控制板）喺掣之前 */
const DOM_ORDER: readonly string[] = ['tv-volume', 'tv-seek', 'tv-play', 'tv-pause', 'tv-stop'];
const order = (part: string) => DOM_ORDER.indexOf(part);
