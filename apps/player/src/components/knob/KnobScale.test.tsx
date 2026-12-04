import { render } from '@testing-library/react';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { KnobScale } from './KnobScale';

const FROM_DEG = 185;
const TO_DEG = 376.25;
/** 角度比較：px() 留一位小數（四捨五入），比較到半度 */
const DEG_DIGITS = 0;

const renderScale = (positions: number, current: number, heartShown?: boolean) =>
    render(
        <svg>
            <KnobScale
                layout={LAYOUT}
                positions={positions}
                current={current}
                accent="#c8442b"
                heartShown={heartShown}
            />
        </svg>,
    ).container;

const ticks = (positions: number, current: number, heartShown?: boolean) => [
    ...renderScale(positions, current, heartShown).querySelectorAll<SVGElement>(
        '[data-part="scale-tick"]',
    ),
];

const embosses = (positions: number, current: number) => [
    ...renderScale(positions, current).querySelectorAll<SVGElement>(
        '[data-part="scale-tick-emboss"]',
    ),
];

/** 刻度線嘅角度（inline transform：先移去旋鈕中心再轉） */
const degOf = (tick: SVGElement | undefined) =>
    Number(/rotate\(([-\d.]+)deg\)/.exec(tick?.style.transform ?? '')?.[1]);

/* 設計稿 knobScale()：每格一條刻度線（連 ♥ 嗰格），每 4 格一條長線，而家嗰格用專輯色 */
describe('KnobScale', () => {
    it('should draw one tick per position, the ♥ position included', () => {
        expect(ticks(22, 10)).toHaveLength(22);
        expect(ticks(1, 0)).toHaveLength(1);
    });

    it('should colour and lengthen the tick of the current disc', () => {
        const all = ticks(22, 10);
        expect(all[10]).toHaveAttribute('stroke', '#c8442b');
        expect(all[10]).toHaveAttribute('data-on', 'true');
        expect(all[9]).not.toHaveAttribute('stroke', '#c8442b');
    });

    it('should make every fourth tick long', () => {
        const all = ticks(22, 10);
        expect(all[8]).toHaveAttribute('data-long', 'true');
        expect(all[9]).toHaveAttribute('data-long', 'false');
    });

    // 第一條喺 185°（左邊、少少向上），最尾一條（♥）喺 376.25°；刻度線由內圈畫到外圈
    it('should start the scale at 185° and end it at 376.25°', () => {
        const all = ticks(22, 10);
        expect(all[0]?.style.transform).toBe(
            `translate(${LAYOUT.knob.x}px, ${LAYOUT.knob.y}px) rotate(${FROM_DEG}deg)`,
        );
        expect(degOf(all[21])).toBeCloseTo(TO_DEG, DEG_DIGITS);
        expect(all[1]).toHaveAttribute('d', `M${LAYOUT.scale.inner} 0H${LAYOUT.scale.outer}`);
    });

    /* CR-013 D141（設計稿第 22 版補一 stAngle、scaleEnd）：冇收藏時真碟鋪滿成條弧；♥ 嗰條收埋喺弧尾 */
    describe('without the heart', () => {
        it('should spread the real discs over the whole arc', () => {
            const all = ticks(21, 10, false);
            expect(degOf(all[0])).toBeCloseTo(FROM_DEG, DEG_DIGITS);
            expect(degOf(all[20])).toBeCloseTo(TO_DEG, DEG_DIGITS);
            expect(degOf(all[10])).toBeCloseTo(FROM_DEG + (TO_DEG - FROM_DEG) / 2, DEG_DIGITS);
        });

        it('should hide the heart tick at the end of the arc, ready to come back', () => {
            const all = ticks(21, 10, false);
            expect(all).toHaveLength(22);
            expect(all[21]).toHaveAttribute('data-shown', 'false');
            expect(degOf(all[21])).toBeCloseTo(TO_DEG, DEG_DIGITS);
            expect(all[20]).toHaveAttribute('data-shown', 'true');
        });

        it('should show every tick when the heart is there', () => {
            const all = ticks(22, 10, true);
            expect(all.every((tick) => tick.getAttribute('data-shown') === 'true')).toBe(true);
        });
    });

    /* CR-019 T-143（D167、D171；設計稿第 25 版 tickReal()）：深色刻度 + 畫面方向右下嘅白色錯位 */
    describe('realistic skin', () => {
        it('should draw the other ticks in the darker ink', () => {
            expect(ticks(22, 10)[9]).toHaveAttribute('stroke', '#4a4740');
        });

        it('should keep the current tick in the album colour', () => {
            expect(ticks(22, 10)[10]).toHaveAttribute('stroke', '#c8442b');
        });

        it('should put a white copy under each tick, offset down and right on screen', () => {
            const all = embosses(22, 10);
            expect(all).toHaveLength(22);
            expect(all[0]).toHaveAttribute('stroke', '#fff');
            expect(all[0]?.style.transform).toBe(
                `translate(${LAYOUT.knob.x + 1}px, ${LAYOUT.knob.y + 1.4}px) rotate(${FROM_DEG}deg)`,
            );
            expect(all[1]).toHaveAttribute('d', ticks(22, 10)[1]?.getAttribute('d') ?? '');
            // 白色錯位喺刻度下面
            expect(all[0]?.nextElementSibling).toHaveAttribute('data-part', 'scale-tick');
        });

        it('should hide and move the white copy together with its tick', () => {
            const hidden = embosses(21, 10).at(-1);
            expect(hidden).toHaveAttribute('data-shown', 'true');
            const scale = renderScale(21, 10, false).querySelectorAll(
                '[data-part="scale-tick-emboss"]',
            );
            expect([...scale].at(-1)).toHaveAttribute('data-shown', 'false');
            expect([...scale].every((tick) => tick.classList.contains('scale-tick'))).toBe(true);
        });
    });
});
