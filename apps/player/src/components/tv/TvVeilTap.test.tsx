import { fireEvent, render } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { Tv } from './Tv';

const view = (phase: TvView['phase'] = 'open'): TvView => ({
    phase,
    title: 'Room 1',
    accent: '#c8442b',
    glow: '#ff8a6a',
    active: phase === 'closing' ? 'stop' : 'play',
    progress: 0.25,
    timeText: '0:07',
    failed: false,
    video: document.createElement('video'),
    volume: 1,
    muted: false,
    volumeSupported: true,
    positionSec: 7,
    durationSec: 200,
});

const renderTv = (phase: TvView['phase'] = 'open') => {
    const on = {
        onPlay: vi.fn(),
        onPause: vi.fn(),
        onStop: vi.fn(),
        onVolume: vi.fn(),
        onToggleMute: vi.fn(),
        onSeekBy: vi.fn(),
        onSeekTo: vi.fn(),
    };
    const { container } = render(<Tv layout={PHONE_LAYOUT} tv={view(phase)} handlers={on} />);
    const find = (selector: string) => {
        const element = container.querySelector(selector);
        if (!element) throw new Error(`missing ${selector}`);
        return element;
    };
    return { on, find };
};

const MAIN = { button: 0, pointerId: 1 };
const RIGHT = { button: 2, pointerId: 1 };

/** 㩒落同放手（可以喺唔同位置） */
const press = (down: Element, up: Element = down, init: PointerEventInit = MAIN) => {
    fireEvent.pointerDown(down, init);
    fireEvent.pointerUp(up, init);
};

/*
 * U-34 用戶決定：㩒電視以外（電視周圍嘅模糊薄紗）= ■：熄機、收埋（同 ■、Esc 同一條路）。
 * 㩒電視本身（機身、螢幕、掣、扭旋鈕）唔收；㩒落同放手都要喺電視以外先算
 */
describe('Tv veil tap', () => {
    it('should switch the TV off when the veil around it is tapped', () => {
        const { on, find } = renderTv();
        press(find('[data-part="tv-veil"]'));
        expect(on.onStop).toHaveBeenCalledTimes(1);
    });

    it('should switch the TV off when the empty canvas around the set is tapped', () => {
        const { on, find } = renderTv();
        press(find('.tv-svg:not(.tv-svg--over)'));
        expect(on.onStop).toHaveBeenCalledTimes(1);
    });

    it.each(['tv-strip', 'tv-volume', 'tv-play'])('should not close when %s is tapped', (part) => {
        const { on, find } = renderTv();
        press(find(`[data-part="${part}"]`));
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should not close when a knob drag ends outside the TV', () => {
        const { on, find } = renderTv();
        press(find('[data-part="tv-seek"]'), find('[data-part="tv-veil"]'));
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should not close when a press on the veil ends on the TV', () => {
        const { on, find } = renderTv();
        press(find('[data-part="tv-veil"]'), find('[data-part="tv-strip"]'));
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should not close on a secondary mouse button', () => {
        const { on, find } = renderTv();
        press(find('[data-part="tv-veil"]'), undefined, RIGHT);
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should ignore veil taps while the TV is already switching off', () => {
        const { on, find } = renderTv('closing');
        press(find('[data-part="tv-veil"]'));
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should forget a veil press that the browser cancels', () => {
        const { on, find } = renderTv();
        const veil = find('[data-part="tv-veil"]');
        fireEvent.pointerDown(veil, MAIN);
        fireEvent.pointerCancel(veil, MAIN);
        fireEvent.pointerUp(veil, MAIN);
        expect(on.onStop).not.toHaveBeenCalled();
    });
});
