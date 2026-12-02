import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { px } from '../svgNumber';
import { heartHitPoint, heartPoint } from '../../stage/geometry';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { DIAL_PART } from './dialParts';
import { FavHeart } from './FavHeart';

const renderHeart = (props: { open?: boolean; lit?: boolean } = {}) => {
    const onPress = vi.fn();
    const view = render(
        <svg>
            <FavHeart
                layout={LAYOUT}
                open={props.open ?? false}
                lit={props.lit ?? false}
                onPress={onPress}
            />
        </svg>,
    );
    return { ...view, onPress, button: screen.getByRole('button') };
};

const translateOf = (element: Element | null) =>
    (element as SVGElement | null)?.style.transform ?? '';

/* 設計稿 favHeart()：刻度最尾嘅 ♥；平時喺刻度線外面，轉碟時沿同一個角度滑出去字母盤；身處 Favourites 碟時轉紅 */
describe('FavHeart', () => {
    // CR-012 D132：♥ 屬於字母盤：字母盤開住時㩒佢唔算「㩒外面」
    it('should mark itself as a part of the dial', () => {
        expect(renderHeart().button).toHaveAttribute(DIAL_PART);
    });

    it('should be a button that goes to the Favourites disc', () => {
        const { button, onPress } = renderHeart();
        expect(button).toHaveAttribute('aria-label', '前往「我的收藏」');
        expect(button).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(button);
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('should show as pressed and lit while on the Favourites disc', () => {
        const { button } = renderHeart({ lit: true });
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(button.querySelector('[data-part="heart-glow"]')).not.toBeNull();
    });

    it('should sit just outside the scale while closed and on the dial while open', () => {
        const glyphAt = (open: boolean) =>
            translateOf(renderHeart({ open }).container.querySelector('[data-part="heart-glyph"]'));
        const near = heartPoint(LAYOUT, 0);
        expect(glyphAt(false)).toContain(`translate(${px(near.x)}px, ${px(near.y)}px)`);
        cleanup();
        const far = heartPoint(LAYOUT, 1);
        expect(glyphAt(true)).toContain(`translate(${px(far.x)}px, ${px(far.y)}px)`);
    });

    // CR-013 D141：冇收藏 = 冇 ♥ 掣（刻度尾同字母盤上面都冇）；㩒唔到、Tab 唔到、讀屏唔讀
    it('should hide out of reach when there is no Favourites disc', () => {
        const onPress = vi.fn();
        const { container } = render(
            <svg>
                <FavHeart layout={LAYOUT} open lit={false} shown={false} onPress={onPress} />
            </svg>,
        );
        const heart = container.querySelector('.fav-heart') as SVGElement;
        expect(heart).toHaveAttribute('data-shown', 'false');
        expect(heart).toHaveAttribute('pointer-events', 'none');
        expect(heart).toHaveAttribute('aria-hidden', 'true');
        expect(heart).toHaveAttribute('tabindex', '-1');
        fireEvent.click(heart);
        fireEvent.keyDown(heart, { key: 'Enter' });
        expect(onPress).not.toHaveBeenCalled();
    });

    it('should be shown by default', () => {
        const { button } = renderHeart();
        expect(button).toHaveAttribute('data-shown', 'true');
        expect(button).not.toHaveAttribute('pointer-events');
    });

    it('should keep its touch area just off the knob while closed', () => {
        const hit = renderHeart().container.querySelector('[data-part="heart-hit"]');
        const { x, y } = heartHitPoint(LAYOUT, 0);
        expect(translateOf(hit)).toContain(`translate(${px(x)}px, ${px(y)}px)`);
    });

    /* S-317：♥ 收埋嗰陣佢有 focus（例如喺空嘅 ♥ 碟 Tab 去 ♥ 再 Enter 返之前嗰隻碟）：focus 交畀旋鈕 */
    describe('hiding with the focus', () => {
        const Tree = ({ shown }: { shown: boolean }) => {
            const knob = useRef<SVGGElement>(null);
            return (
                <svg>
                    <g ref={knob} tabIndex={0} data-testid="knob" />
                    <FavHeart
                        layout={LAYOUT}
                        open={false}
                        lit={false}
                        shown={shown}
                        focusOnHide={knob}
                        onPress={() => undefined}
                    />
                </svg>
            );
        };

        it('should hand the focus to the knob when it hides while focused', () => {
            const { rerender } = render(<Tree shown />);
            screen.getByRole('button').focus();
            rerender(<Tree shown={false} />);
            expect(document.activeElement).toBe(screen.getByTestId('knob'));
        });

        it('should leave the focus alone when it hides without it', () => {
            const outside = document.createElement('button');
            document.body.append(outside);
            const { rerender } = render(<Tree shown />);
            outside.focus();
            rerender(<Tree shown={false} />);
            expect(document.activeElement).toBe(outside);
            outside.remove();
        });
    });
});
