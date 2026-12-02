import { PHONE_LAYOUT } from '../../stage/layouts';
import { armCurve, headAngleDeg } from './armShape';

/*
 * T-119（Functional Spec D126；設計稿第 21 版 ARM_CURVE、armHeadDeg()）：針頭殼角度 = 彎管尾（二次曲線）嘅切線，
 * 即係控制點指向終點，針頭同彎管成一直線；唔寫死角度
 */
describe('armCurve', () => {
    it('should run the tube straight, then bend it through a control point in front of the head', () => {
        expect(armCurve(PHONE_LAYOUT.arm)).toEqual({
            straightTo: 640 * 0.76,
            control: { x: 562, y: 0 },
            end: { x: 582, y: -30 },
        });
    });
});

describe('headAngleDeg', () => {
    it('should turn the headshell along the end tangent of the tube (about −56°)', () => {
        expect(headAngleDeg(PHONE_LAYOUT.arm)).toBeCloseTo(
            (Math.atan2(-30, 20) * 180) / Math.PI,
            6,
        );
        expect(headAngleDeg(PHONE_LAYOUT.arm)).toBeCloseTo(-56.3, 1);
    });

    it('should mirror the angle when the arm bends the other way', () => {
        expect(headAngleDeg({ ...PHONE_LAYOUT.arm, bend: 1 })).toBeCloseTo(56.3, 1);
    });
});
