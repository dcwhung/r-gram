import { act, fireEvent, render } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { MOTION } from '../../config/motion';
import { DeskContext } from '../../stage/DeskContext';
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

const { tvVeilArmMs } = MOTION.input;
const { dragThresholdPx } = PHONE_LAYOUT.tv.knobs;

/** 等過開電視之後唔理薄紗嘅時間（連㩒兩下觀看 MV，第二下唔熄） */
const waitArmed = () => act(() => vi.advanceTimersByTime(tvVeilArmMs));

/** `armed = false`：啱啱開咗電視（仲喺唔理薄紗嘅時間入面）；`desk`：電腦機身（CR-033） */
const renderTv = (phase: TvView['phase'] = 'open', armed = true, desk = false) => {
    const on = {
        onPlay: vi.fn(),
        onPause: vi.fn(),
        onStop: vi.fn(),
        onVolume: vi.fn(),
        onToggleMute: vi.fn(),
        onSeekBy: vi.fn(),
        onSeekTo: vi.fn(),
    };
    const { container } = render(
        <DeskContext.Provider value={desk}>
            <Tv layout={PHONE_LAYOUT} tv={view(phase)} handlers={on} />
        </DeskContext.Provider>,
    );
    if (armed) waitArmed();
    const find = (selector: string) => {
        const element = container.querySelector(selector);
        if (!element) throw new Error(`missing ${selector}`);
        return element;
    };
    return { on, find, container };
};

const MAIN = { button: 0, pointerId: 1 };
const RIGHT = { button: 2, pointerId: 1 };
const OTHER_FINGER = { button: 0, pointerId: 2 };

/** 瀏覽器嘅 click 落喺 down 同 up 兩個 target 最近嘅共同祖先 */
const clickTarget = (down: Element, up: Element): Element => {
    let node: Element | null = down;
    while (node && !node.contains(up)) node = node.parentElement;
    return node ?? up;
};

/** 㩒落同放手（可以喺唔同位置），跟住嗰下 click（好似瀏覽器咁） */
const press = (
    down: Element,
    up: Element = down,
    init: PointerEventInit = MAIN,
    upInit: PointerEventInit = init,
) => {
    fireEvent.pointerDown(down, init);
    fireEvent.pointerUp(up, upInit);
    fireEvent.click(clickTarget(down, up), { button: 0 });
};

/*
 * U-34 用戶決定：㩒電視以外（電視周圍嘅模糊薄紗）= ■：熄機、收埋（同 ■、Esc 同一條路）。
 * 㩒電視本身（機身、螢幕、掣、扭旋鈕）唔收；㩒落同放手都要喺電視以外先算
 */
describe('Tv veil tap', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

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

    // S-675 (1)：螢幕（`.tv-screen` 係 pointer-events: none）會穿落機身入面嘅玻璃
    it('should not close when the screen area is pressed', () => {
        const { on, find } = renderTv();
        press(find('[data-part="tv-glass"]'));
        expect(on.onStop).not.toHaveBeenCalled();
    });

    // S-675 (2)
    it('should not close when one finger presses outside and another lifts outside', () => {
        const { on, find } = renderTv();
        const veil = find('[data-part="tv-veil"]');
        press(veil, veil, MAIN, OTHER_FINGER);
        expect(on.onStop).not.toHaveBeenCalled();
    });

    // W-091：熄機喺 click 先做，咁嗰下 click 由電視自己食咗，唔會落去背後
    it('should wait for the click before switching off', () => {
        const { on, find } = renderTv();
        const veil = find('[data-part="tv-veil"]');
        fireEvent.pointerDown(veil, MAIN);
        fireEvent.pointerUp(veil, MAIN);
        expect(on.onStop).not.toHaveBeenCalled();
        fireEvent.click(veil, { button: 0 });
        expect(on.onStop).toHaveBeenCalledTimes(1);
    });

    it('should not close on a click without a press outside', () => {
        const { on, find } = renderTv();
        fireEvent.click(find('[data-part="tv-veil"]'), { button: 0 });
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should not close on a press that began before the TV was there', () => {
        const { on, find } = renderTv();
        const veil = find('[data-part="tv-veil"]');
        fireEvent.pointerUp(veil, MAIN);
        fireEvent.click(veil, { button: 0 });
        expect(on.onStop).not.toHaveBeenCalled();
    });

    // 喺薄紗上面掃一下（冇 pointercancel）唔算㩒
    it('should not close when the finger swipes across the veil', () => {
        const { on, find } = renderTv();
        const veil = find('[data-part="tv-veil"]');
        press(
            veil,
            veil,
            { ...MAIN, clientX: 100, clientY: 100 },
            { ...MAIN, clientX: 100 + dragThresholdPx, clientY: 100 },
        );
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should still close when the finger only wobbles on the veil', () => {
        const { on, find } = renderTv();
        const veil = find('[data-part="tv-veil"]');
        press(
            veil,
            veil,
            { ...MAIN, clientX: 100, clientY: 100 },
            { ...MAIN, clientX: 100 + dragThresholdPx - 1, clientY: 100 },
        );
        expect(on.onStop).toHaveBeenCalledTimes(1);
    });

    // 連㩒兩下觀看 MV：第一下開電視，第二下落喺薄紗，唔好即刻熄
    it('should ignore the veil just after the TV comes up', () => {
        const { on, find } = renderTv('open', false);
        const veil = find('[data-part="tv-veil"]');
        press(veil);
        expect(on.onStop).not.toHaveBeenCalled();
        waitArmed();
        press(veil);
        expect(on.onStop).toHaveBeenCalledTimes(1);
    });
});

/*
 * W-180（D181、D242）：電腦嘅模糊層淨係蓋機身；機身外面（枱面）由一塊透明感應層接住，㩒佢 = ■。
 * 感應層喺模糊層之前（疊喺下面），機身入面照舊係模糊層接；非電腦冇呢塊（DOM 不變）
 */
describe('Tv table tap on a desktop', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should switch the TV off when the table outside the body is tapped', () => {
        const { on, find } = renderTv('open', true, true);
        press(find('[data-part="tv-hit"]'));
        expect(on.onStop).toHaveBeenCalledTimes(1);
    });

    it('should put the hit layer under the veil', () => {
        const { find } = renderTv('open', true, true);
        expect(find('[data-part="tv-hit"]').nextElementSibling).toBe(find('[data-part="tv-veil"]'));
        expect(find('[data-part="tv-hit"]')).toHaveAttribute('aria-hidden', 'true');
    });

    it('should ignore table taps while the TV is switching off', () => {
        const { on, find } = renderTv('closing', true, true);
        press(find('[data-part="tv-hit"]'));
        expect(on.onStop).not.toHaveBeenCalled();
    });

    it('should not add the hit layer away from a desktop', () => {
        const { container } = renderTv();
        expect(container.querySelector('[data-part="tv-hit"]')).toBeNull();
    });
});
