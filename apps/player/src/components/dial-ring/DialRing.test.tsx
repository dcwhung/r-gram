import { act, render } from '@testing-library/react';
import { MOTION } from '../../config/motion';
import { polar } from '../../stage/geometry';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { px } from '../svgNumber';
import { DialRing } from './DialRing';

/** 字母圈上面 deg 嗰點（相對旋鈕中心，inline transform 嘅寫法） */
const polarPx = (deg: number) => {
    const at = polar({ x: 0, y: 0 }, LAYOUT.dial.letters, deg);
    return `${px(at.x)}px, ${px(at.y)}px`;
};

/** 第 18 版嘅 22 格（DIAL_KEYS） */
const KEYS = [
    'A',
    'B',
    'C',
    'D',
    'E',
    'F',
    'G',
    'H',
    'I',
    'J',
    'K',
    'F',
    '呢',
    '在',
    '橡',
    'W',
    'R',
    'R',
    '電',
    '終',
    '讓',
    '♥',
];

const renderRing = (current: number, open = true) =>
    render(
        <svg>
            <DialRing layout={LAYOUT} keys={KEYS} current={current} open={open} accent="#c8442b" />
        </svg>,
    ).container;

const letters = (container: HTMLElement) =>
    [...container.querySelectorAll('[data-part="dial-letter"]')].map((text) => text.textContent);

/* 設計稿 dialRing()；Functional Spec D28：22 格每 3 格一個字母，其餘細點；揀中嗰格永遠出字母，放大兼粗 */
describe('DialRing', () => {
    it('should show sparse letters and dots like mockup version 18 with K selected', () => {
        const container = renderRing(10);
        expect(letters(container)).toEqual(['A', 'D', 'G', 'K', '呢', 'W', '電']);
        expect(container.querySelectorAll('[data-part="dial-dot"]')).toHaveLength(14);
    });

    it('should not draw ♥ (the heart button moves onto the dial itself)', () => {
        expect(letters(renderRing(10))).not.toContain('♥');
    });

    it('should draw the selected letter larger in the regular slab face', () => {
        const container = renderRing(10);
        const selected = container.querySelector('[data-current="true"] [data-part="dial-letter"]');
        expect(selected).toHaveTextContent('K');
        expect(selected).toHaveAttribute('font-size', '46');
        expect(selected).toHaveClass('dial-letter--current');
        const other = container.querySelector('[data-current="false"] [data-part="dial-letter"]');
        expect(other).toHaveAttribute('font-size', '28');
    });

    it('should draw CJK letters a little smaller', () => {
        const container = renderRing(12);
        const selected = container.querySelector('[data-current="true"] [data-part="dial-letter"]');
        expect(selected).toHaveTextContent('呢');
        expect(Number(selected?.getAttribute('font-size'))).toBeCloseTo(46 * 0.82, 1);
    });

    it('should mark the selected position with the album colour, but not on ♥', () => {
        expect(renderRing(10).querySelector('[data-part="dial-mark"]')).toHaveAttribute(
            'stroke',
            '#c8442b',
        );
        expect(renderRing(21).querySelector('[data-part="dial-mark"]')).toBeNull();
    });

    it('should be decoration only: the knob slider speaks for it', () => {
        expect(renderRing(10).querySelector('[data-part="dial-ring"]')).toHaveAttribute(
            'aria-hidden',
            'true',
        );
    });

    it('should shrink into the knob and hide while closed', () => {
        const container = renderRing(10, false);
        const plate = container.querySelector('[data-part="dial-plate"]') as SVGElement;
        expect(plate.style.opacity).toBe('0');
        expect(plate.style.transform).toBe('scale(0.42)');
        const key = container.querySelector('[data-part="dial-key"]') as SVGElement;
        expect(key.style.opacity).toBe('0');
    });

    // T-132：收返時字母同底盤一齊淡走，唔逐個遲（CSS 用 data-open 揀收返嘅過場）
    it('should close every letter at once, with the plate', () => {
        const container = renderRing(10, false);
        expect(container.querySelector('[data-part="dial-ring"]')).toHaveAttribute(
            'data-open',
            'false',
        );
        const delays = [...container.querySelectorAll<SVGElement>('[data-part="dial-key"]')].map(
            (key) => key.style.transitionDelay,
        );
        expect(new Set(delays)).toEqual(new Set(['']));
    });

    it('should mark the ring open while open', () => {
        expect(renderRing(10, true).querySelector('[data-part="dial-ring"]')).toHaveAttribute(
            'data-open',
            'true',
        );
    });

    /* CR-013 D141：冇收藏 = 冇 ♥ 格：每隻真碟一格，鋪滿成條弧；最後一隻真碟照有專輯色弧 */
    describe('without the heart', () => {
        const REAL_KEYS = KEYS.slice(0, -1);
        const renderReal = (current: number, keys: readonly string[] = REAL_KEYS) =>
            render(
                <svg>
                    <DialRing
                        layout={LAYOUT}
                        keys={keys}
                        current={current}
                        open
                        accent="#c8442b"
                        hasHeart={false}
                    />
                </svg>,
            );

        it('should give every real disc a position, the last one included', () => {
            const { container } = renderReal(20);
            expect(container.querySelectorAll('[data-part="dial-key"]')).toHaveLength(21);
            expect(letters(container)).toContain('讓');
        });

        it('should mark the last real disc with the album colour', () => {
            const { container } = renderReal(20);
            expect(container.querySelector('[data-part="dial-mark"]')).not.toBeNull();
        });

        it('should place the last real disc at the end of the arc', () => {
            const { container } = renderReal(20);
            const keys = container.querySelectorAll<SVGElement>('[data-part="dial-key"]');
            const end = polarPx(LAYOUT.scale.toDeg);
            expect(keys[20]?.style.transform).toContain(`translate(${end})`);
        });

        // 收藏第一首／全部取消：字母用 scaleRespreadMs 轉去新位置（CSS：data-respread）
        it('should flag a re-spread when the number of positions changes', () => {
            vi.useFakeTimers();
            const { container, rerender } = renderReal(10);
            const root = () => container.querySelector('[data-part="dial-ring"]');
            expect(root()).toHaveAttribute('data-respread', 'false');
            rerender(
                <svg>
                    <DialRing layout={LAYOUT} keys={KEYS} current={10} open accent="#c8442b" />
                </svg>,
            );
            expect(root()).toHaveAttribute('data-respread', 'true');
            act(() => vi.advanceTimersByTime(MOTION.scene.scaleRespreadMs));
            expect(root()).toHaveAttribute('data-respread', 'false');
            vi.useRealTimers();
        });
    });

    it('should open the letters clockwise one after another', () => {
        const container = renderRing(10, true);
        const delays = [...container.querySelectorAll<SVGElement>('[data-part="dial-key"]')].map(
            (key) => parseFloat(key.style.transitionDelay),
        );
        expect(delays[0]).toBe(0);
        expect(delays[20]).toBeGreaterThan(delays[1] ?? 0);
    });
});
