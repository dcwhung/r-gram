import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { px } from '../svgNumber';
import { MetalButton } from './MetalButton';

const renderButton = (props: Partial<Parameters<typeof MetalButton>[0]> = {}) => {
    const onPress = vi.fn();
    const { container } = render(
        <svg>
            <MetalButton
                x={112}
                y={1380}
                icon="info"
                label="歌書"
                glow="#24f96f"
                metrics={PHONE_LAYOUT.buttons}
                hitRadius={61}
                onPress={onPress}
                {...props}
            />
        </svg>,
    );
    return { onPress, container, button: screen.getByRole('button', { name: '歌書' }) };
};

/** 掣面嗰個 icon（凹刻嘅白色錯位喺 icon-emboss 入面，唔計） */
const faceIcon = (container: HTMLElement) =>
    container.querySelector(':not([data-part="icon-emboss"]) > [data-part="icon"]');

describe('MetalButton', () => {
    it('should call onPress when clicked', async () => {
        const { button, onPress } = renderButton();
        await userEvent.click(button);
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it.each(['Enter', ' '])('should call onPress on the %j key', (key) => {
        const { button, onPress } = renderButton();
        fireEvent.keyDown(button, { key });
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    // B-026：focus 圈另畫一個喺掣（連停用遮罩）上面，線粗唔跟舞台縮放
    it('should draw the focus ring above the button with a non-scaling stroke', () => {
        const { button, container } = renderButton({ disabled: true });
        const ring = container.querySelector('[data-part="focus-ring"]');
        expect(button.lastElementChild).toBe(ring);
        expect(ring).toHaveAttribute('vector-effect', 'non-scaling-stroke');
        expect(ring).toHaveAttribute('fill', 'none');
        expect(ring).toHaveAttribute('pointer-events', 'none');
        expect(ring).toHaveAttribute('r', '61');
    });

    it('should stay focusable but not react when disabled', async () => {
        const { button, onPress } = renderButton({ disabled: true });
        expect(button).toHaveAttribute('aria-disabled', 'true');
        expect(button).toHaveAttribute('tabindex', '0');
        await userEvent.click(button);
        fireEvent.keyDown(button, { key: 'Enter' });
        expect(onPress).not.toHaveBeenCalled();
    });

    it('should show the glow ring and tint the icon only when lit', () => {
        const off = renderButton();
        expect(off.container.querySelector('[data-part="glow-ring"]')).toBeNull();
        off.container.remove();

        const on = renderButton({ lit: true });
        expect(on.container.querySelector('[data-part="glow-ring"]')).toHaveAttribute(
            'stroke',
            '#24f96f',
        );
        expect(faceIcon(on.container)).toHaveAttribute('fill', '#24f96f');
    });

    /* S-034：光圈係外觀，「已按下」係開關掣嘅狀態，兩樣分開；唔係開關掣就唔出 aria-pressed */
    it('should not announce a pressed state just because it is lit', () => {
        expect(renderButton().button).not.toHaveAttribute('aria-pressed');
        cleanup();
        expect(renderButton({ lit: true }).button).not.toHaveAttribute('aria-pressed');
    });

    it.each([true, false])('should announce pressed = %s on a toggle button', (pressed) => {
        const { button } = renderButton({ pressed });
        expect(button).toHaveAttribute('aria-pressed', String(pressed));
    });

    it('should not light up just because it is pressed', () => {
        const { container } = renderButton({ pressed: true });
        expect(container.querySelector('[data-part="glow-ring"]')).toBeNull();
    });

    // B-025（S-039）：呢度只驗 prop 原樣出返；44pt 由幾何表計，喺 SmallButtons.test.tsx 驗
    it('should give the touch target the radius it is told', () => {
        const { container } = renderButton();
        expect(container.querySelector('[data-part="hit"]')).toHaveAttribute('r', '61');
    });

    /* CR-019 T-145（D172、D176；設計稿第 25 版 buttonReal()） */
    describe('realistic skin', () => {
        const X = 112;
        const Y = 1380;
        const K = PHONE_LAYOUT.buttons.r / 16.3;

        it('should draw brushed aluminium inside a bevelled silver ring', () => {
            const { container } = renderButton();
            expect(container.querySelector('[data-part="button-bevel"]')).toHaveAttribute(
                'fill',
                'url(#rs-bevel)',
            );
            expect(container.querySelector('use')).toHaveAttribute('href', '#rt-alu');
            expect(container.innerHTML).not.toContain('data:');
        });

        it('should recess the icon: a white copy offset down and right under a dark icon', () => {
            const { container } = renderButton();
            const emboss = container.querySelector('[data-part="icon-emboss"]');
            expect(emboss).toHaveAttribute('opacity', '0.9');
            expect(emboss?.querySelector('[data-part="icon"]')).toHaveAttribute('fill', '#fff');
            expect(
                emboss?.querySelector('[data-part="icon"]')?.getAttribute('transform'),
            ).toContain(`translate(${px(X + 0.35 * K)} ${px(Y + 0.5 * K)})`);
            expect(faceIcon(container)).toHaveAttribute('fill', '#232426');
        });

        it('should keep the lit ring in the album colour', () => {
            const { container } = renderButton({ lit: true, glow: '#c8442b' });
            expect(container.querySelector('[data-part="glow-ring"]')).toHaveAttribute(
                'stroke',
                '#c8442b',
            );
            expect(faceIcon(container)).toHaveAttribute('fill', '#c8442b');
        });

        it('should drop its shadows to the bottom left', () => {
            const drops = [...renderButton().container.querySelectorAll('[data-part="real-drop"]')];
            expect(drops).toHaveLength(2);
            drops.forEach((drop) => {
                expect(Number(drop.getAttribute('cx'))).toBeLessThan(X);
                expect(Number(drop.getAttribute('cy'))).toBeGreaterThan(Y);
            });
        });

        it('should veil a disabled button in the ivory of the stage', () => {
            const { container } = renderButton({ disabled: true });
            const veil = container.querySelector('[data-part="disabled-veil"]');
            expect(veil).toHaveAttribute('fill', '#f7f3ea');
            expect(veil).toHaveAttribute('opacity', '0.62');
            cleanup();
            expect(
                renderButton().container.querySelector('[data-part="disabled-veil"]'),
            ).toBeNull();
        });
    });
});
