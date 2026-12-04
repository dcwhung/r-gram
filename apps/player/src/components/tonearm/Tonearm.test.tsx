import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import type { ArmLeadIn, ArmPose } from './armPose';
import { Tonearm } from './Tonearm';

const renderArm = (pose: ArmPose, leadIn: ArmLeadIn = null) => {
    const { container } = render(
        <svg>
            <Tonearm arm={PHONE_LAYOUT.arm} pose={pose} leadIn={leadIn} glow="#24f96f" />
        </svg>,
    );
    const part = (name: string) => container.querySelector<SVGElement>(`[data-part="${name}"]`);
    return Object.assign(part, { container });
};

/** CR-019 D168：播放角度 99.2（J 位主管方向）；泊位角度不變 */
const PARK = 'translate(900px, 330px) rotate(176deg)';
const PLAY = 'translate(900px, 330px) rotate(99.2deg)';
/**
 * 設計稿第 25 版 ARM_REAL.shadow (−11, 8)、lifted (−18, 14)（預覽 px，畫面方向）× 1080 / 393；
 * 升針 = 成支臂放大 1.018（ARM_LIFT）
 */
const DOWN = { lift: 'scale(1)', shadow: 'translate(-30.2px, 22px)' };
const UP = { lift: 'scale(1.018)', shadow: 'translate(-49.5px, 38.5px)' };
const LED_OFF = '#2a2b2e';

/** 而家嘅樣：角度、升定落、落影、小燈 */
const look = (part: ReturnType<typeof renderArm>) => ({
    arm: part('arm')?.style.transform,
    lift: part('arm-lift')?.style.transform,
    shadow: part('arm-shadow')?.style.transform,
    led: part('led')?.getAttribute('fill'),
    glow: part('led-glow') !== null,
});

describe('Tonearm', () => {
    it('should rest at the park angle with the needle down and the lamp dark grey when parked', () => {
        expect(look(renderArm('parked'))).toEqual({
            arm: PARK,
            ...DOWN,
            led: LED_OFF,
            glow: false,
        });
    });

    it('should lower the needle over the disc at 99.2° and light the cartridge lamp when playing', () => {
        expect(look(renderArm('playing'))).toEqual({
            arm: PLAY,
            ...DOWN,
            led: '#24f96f',
            glow: true,
        });
    });

    // CR-003 決定 11：暫停 = 唱臂留喺碟上面原位、唱針略為升起（放大 + 影移遠）、小燈熄
    it('should stay at the play angle, scale up and push the shadow further when paused', () => {
        expect(look(renderArm('lifted'))).toEqual({
            arm: PLAY,
            ...UP,
            led: LED_OFF,
            glow: false,
        });
    });

    // 由泊位開始播：第一段升高住轉入，第二段放低；小燈等放低之後先著
    it('should swing in lifted, then lower the needle, keeping the lamp off during the lead-in', () => {
        const off = { led: LED_OFF, glow: false };
        expect(look(renderArm('playing', 'swing'))).toEqual({ arm: PLAY, ...UP, ...off });
        expect(look(renderArm('playing', 'drop'))).toEqual({ arm: PLAY, ...DOWN, ...off });
    });
});

/* CR-019 D168、技術設計：成組喺預覽座標畫，scale(RS) rotate(−99.2) translate(−軸心) */
describe('Tonearm J shape in preview coordinates', () => {
    it('should draw the arm in the preview coordinates of the play angle', () => {
        const part = renderArm('parked');
        const body = part('arm-body');
        expect(body).toHaveAttribute(
            'transform',
            'scale(2.7481) rotate(-99.2) translate(-327.5 -239.3)',
        );
        expect(body?.querySelector(':scope > g > path')).toHaveAttribute(
            'd',
            'M327.5 239.3 298.2 419.77Q296.12 432.6 298.31 441.33L301.48 453.94',
        );
        expect(body?.querySelectorAll(':scope > g:first-child > path')).toHaveLength(6);
    });

    it('should draw a silver headshell at the end of the tube', () => {
        const head = renderArm('parked')('arm-body')?.querySelector(
            '[transform="translate(301.48 453.94) rotate(75.9)"] [fill="url(#rg-arm-head-silver)"]',
        );
        expect(head).not.toBeNull();
    });

    // 底座唔跟唱臂轉：預覽座標換算入設計單位，軸心放喺 arm (900, 330)；紋理用 <use>，唔內嵌圖
    it('should keep the base still and draw it with the shared armBase texture', () => {
        const part = renderArm('playing');
        const base = part('arm-base');
        expect(base).toHaveAttribute(
            'transform',
            'translate(900 330) scale(2.7481) translate(-327.5 -239.3)',
        );
        expect(base?.querySelector('use')).toHaveAttribute('href', '#rt-armBase');
        expect(part.container.querySelector('image')).toBeNull();
    });
});

/* S-651：光喺右上，落影喺畫面左下；喺轉動組入面先轉返 −角度、移位、再轉返角度 */
describe('Tonearm shadow in screen space', () => {
    it.each<[ArmPose, string]>([
        ['parked', '176deg'],
        ['playing', '99.2deg'],
    ])('should cancel the arm turn around the shadow offset when %s', (pose, deg) => {
        const part = renderArm(pose);
        expect(part('arm-shadow-unturn')?.style.transform).toBe(`rotate(-${deg})`);
        expect(part('arm-shadow-turn')?.style.transform).toBe(`rotate(${deg})`);
        expect(part('arm-shadow-unturn')?.contains(part('arm-shadow'))).toBe(true);
        expect(part('arm-shadow')?.contains(part('arm-shadow-turn'))).toBe(true);
    });
});

/* D168：唱頭小燈保留，喺唱頭座標 (14, 0) */
describe('Tonearm cartridge lamp', () => {
    it('should sit between the two slots of the headshell', () => {
        const part = renderArm('playing');
        const lamp = part.container.querySelector('[data-swap="led"]');
        expect(lamp?.parentElement).toHaveAttribute(
            'transform',
            'translate(301.48 453.94) rotate(75.9)',
        );
        expect(lamp?.contains(part('led'))).toBe(true);
        expect(part('led')).toHaveAttribute('cx', '14');
        expect(part('led')).toHaveAttribute('cy', '0');
        expect(part('led')).toHaveAttribute('r', '1.6');
        expect(part('led-glow')).toHaveAttribute('r', '3.6');
    });
});

/* T-036：揀碟期間唱臂淡出咗，姿勢變就即時到位（冇轉動過場） */
describe('Tonearm moving out of sight', () => {
    it('should flag the arm to move without a transition when instant', () => {
        const { container } = render(
            <svg>
                <Tonearm arm={PHONE_LAYOUT.arm} pose="playing" instant glow="#24f96f" />
            </svg>,
        );
        expect(container.querySelector('[data-part="arm"]')).toHaveAttribute(
            'data-instant',
            'true',
        );
    });

    it('should move with a transition otherwise', () => {
        expect(renderArm('playing')('arm')).not.toHaveAttribute('data-instant');
    });
});
