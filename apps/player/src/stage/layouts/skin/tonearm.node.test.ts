// @vitest-environment node
import { ARM_BASE_R, PREVIEW_TO_DESIGN } from '../../../components/textures/stops';
import { PHONE_LAYOUT } from '../phone';
import { ARM_SKIN } from './tonearm';

const RAD_TO_DEG = 180 / Math.PI;

/** 臂管路徑第一段（軸心 → 主管尾）嘅方向（度） */
const mainTubeDeg = (): number => {
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = (
        /^M([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)/.exec(ARM_SKIN.path) ?? []
    )
        .slice(1)
        .map(Number);
    return Math.atan2(y1 - y0, x1 - x0) * RAD_TO_DEG;
};

/* CR-019 D168：J 位唱臂嘅預覽座標同幾何表一致 */
describe('ARM_SKIN', () => {
    it('should start the tube at the pivot', () => {
        expect(ARM_SKIN.path.startsWith(`M${ARM_SKIN.pivot.x} ${ARM_SKIN.pivot.y} `)).toBe(true);
    });

    // 設計稿 ARM_REAL.play：主管方向 (327.5, 239.3) → (298.2, 419.77) = 播放角度
    it('should point the main tube along the play angle of the layout', () => {
        expect(mainTubeDeg()).toBeCloseTo(PHONE_LAYOUT.arm.playDeg, 1);
    });

    // 預覽軸心 × RS = 設計單位軸心（x）；底座半徑換算之後同幾何表 base 差唔過 1
    it('should map the preview pivot and base onto the layout arm', () => {
        expect(ARM_SKIN.pivot.x * PREVIEW_TO_DESIGN).toBeCloseTo(PHONE_LAYOUT.arm.x, 0);
        expect(Math.abs(ARM_BASE_R * PREVIEW_TO_DESIGN - PHONE_LAYOUT.arm.base)).toBeLessThan(1);
    });

    // 光喺右上：落影一律向左下，升針時移得更遠
    it('should cast the shadow to the bottom left, further when the needle is lifted', () => {
        const { down, lifted } = ARM_SKIN.shadow;
        expect(down.x).toBeLessThan(0);
        expect(down.y).toBeGreaterThan(0);
        expect(lifted.x).toBeLessThan(down.x);
        expect(lifted.y).toBeGreaterThan(down.y);
    });

    it('should place the lamp between the headshell slots and keep it dark grey when off', () => {
        expect(ARM_SKIN.led).toMatchObject({ x: 14, y: 0, r: 1.6, halo: 3.6, off: '#2a2b2e' });
    });
});
