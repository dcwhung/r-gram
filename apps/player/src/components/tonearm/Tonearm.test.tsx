import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { SPLIT_DECK } from '../../stage/layouts/duoSplit';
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

/** CR-019 D173：播放角度 99.2（J 位主管方向）；泊位角度不變 */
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

/* CR-019 D173、技術設計：成組喺預覽座標畫，scale(RS) rotate(−99.2) translate(−軸心) */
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

/* D173：唱頭小燈保留，喺唱頭座標 (14, 0) */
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

/*
 * CR-026 D214：`side` 控制方向。右（預設）= 主畫面，冇外層；左 = 軸心喺 arm、轉 turnDeg、左右反轉（J 頭向左），
 * 唱臂喺外層入面由原點畫。D213：落影（臂、底座）換算返畫面方向，照舊向左下
 */
describe('Tonearm side', () => {
    const LEFT_ARM = { ...PHONE_LAYOUT.arm, x: 1608, y: 512, parkDeg: 154 };
    const renderLeft = (pose: ArmPose) => {
        const { container } = render(
            <svg>
                <Tonearm arm={LEFT_ARM} side="left" turnDeg={40} pose={pose} glow="#24f96f" />
            </svg>,
        );
        return (name: string) => container.querySelector<SVGElement>(`[data-part="${name}"]`);
    };

    it('should draw the main arm on the right without an outer frame by default', () => {
        expect(renderArm('playing')('arm-side')).toBeNull();
    });

    it('should mirror the left arm around its pivot and turn it by turnDeg', () => {
        const part = renderLeft('playing');
        expect(part('arm-side')).toHaveAttribute('data-side', 'left');
        expect(part('arm-side')).toHaveAttribute(
            'transform',
            'translate(1608 512) rotate(40) scale(-1 1)',
        );
        expect(part('arm-side')?.contains(part('arm-base'))).toBe(true);
        expect(part('arm')?.style.transform).toBe('translate(0px, 0px) rotate(99.2deg)');
        expect(part('arm-base')).toHaveAttribute(
            'transform',
            'translate(0 0) scale(2.7481) translate(-327.5 -239.3)',
        );
    });

    it('should park the left arm at its own park angle', () => {
        expect(renderLeft('parked')('arm')?.style.transform).toBe(
            'translate(0px, 0px) rotate(154deg)',
        );
    });

    // (−11, 8)、(−18, 14) 預覽 px 轉返 −40° 再左右反轉，× 1080 / 393
    it.each<[ArmPose, string]>([
        ['playing', 'translate(9px, 36.3px)'],
        ['lifted', 'translate(13.2px, 61.3px)'],
    ])('should keep the arm shadow to the lower left on screen when %s', (pose, offset) => {
        expect(renderLeft(pose)('arm-shadow')?.style.transform).toBe(offset);
    });

    // 底座兩層落影 (−7, 10)、(−1.5, 2.5) 同樣換算：喺軸心 (327.5, 239.3) 旁邊
    it('should keep the base shadow to the lower left on screen', () => {
        const drops = renderLeft('playing')('arm-base')?.querySelectorAll(':scope > circle');
        expect(drops?.[0]).toHaveAttribute('cx', '326.4');
        expect(drops?.[0]).toHaveAttribute('cy', '251.5');
        expect(drops?.[1]).toHaveAttribute('cx', '327');
        expect(drops?.[1]).toHaveAttribute('cy', '242.2');
    });
});

/*
 * CR-030（T-091c）：大唱臂由版面讀 `side`、`turnDeg`、`scale`（Duo 打開・橫右屏 SPLIT_DECK.arm，設計稿 bigArm()
 * 同 realistic.js ARM_RS = RS × ARM_SCALE）：外層 = 軸心、轉 turnDeg、左右反轉同縮放；版面冇呢幾項 = 手機照舊
 */
describe('Tonearm side from the layout', () => {
    const renderWith = (props: Partial<Parameters<typeof Tonearm>[0]>) => {
        const { container } = render(
            <svg>
                <Tonearm arm={SPLIT_DECK.arm} pose="playing" glow="#24f96f" {...props} />
            </svg>,
        );
        return (name: string) => container.querySelector<SVGElement>(`[data-part="${name}"]`);
    };

    it('should mirror, turn and scale the arm as the layout says', () => {
        const part = renderWith({});
        expect(part('arm-side')).toHaveAttribute('data-side', 'left');
        expect(part('arm-side')).toHaveAttribute(
            'transform',
            'translate(934 362) rotate(39.2) scale(-0.857 0.857)',
        );
        expect(part('arm')?.style.transform).toBe('translate(0px, 0px) rotate(99.2deg)');
    });

    it('should scale a right-side arm without mirroring it', () => {
        const arm = { ...PHONE_LAYOUT.arm, scale: 0.81 };
        expect(renderWith({ arm })('arm-side')).toHaveAttribute(
            'transform',
            'translate(900 330) rotate(0) scale(0.81 0.81)',
        );
    });

    // 細唱片機（MiniTurntable）由主唱臂展開，再用 props 指定自己嘅方向同角度
    it('should let the side and turn props win over the layout', () => {
        const part = renderWith({ side: 'left', turnDeg: 40 });
        expect(part('arm-side')).toHaveAttribute(
            'transform',
            'translate(934 362) rotate(40) scale(-0.857 0.857)',
        );
    });

    it('should keep the phone arm without an outer frame', () => {
        expect(renderWith({ arm: PHONE_LAYOUT.arm })('arm-side')).toBeNull();
    });
});
