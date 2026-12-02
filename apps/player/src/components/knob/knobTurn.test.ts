import { keyTarget, moveTurn, nearestIndex, startTurn, turnDelta } from './knobTurn';

/** 22 格：每格 (376.25 − 185) ÷ 21 ≈ 9.107° */
const POSITIONS = 22;
const FROM_DEG = 185;
const TO_DEG = 376.25;
const STEP = (TO_DEG - FROM_DEG) / (POSITIONS - 1);
const RANGE = { fromDeg: FROM_DEG, toDeg: TO_DEG };
/** 第 pos 格嘅刻度角度 */
const angleOf = (pos: number) => FROM_DEG + pos * STEP;

/** 指針由 startDeg 開始，pointer 依次經過呢啲角度（null = 喺旋鈕中心），回傳指針嘅角度 */
const turnThrough = (startDeg: number, angles: readonly (number | null)[]) =>
    angles.reduce((turn, deg) => moveTurn(turn, deg, RANGE), startTurn(startDeg)).pointerDeg;

describe('turnDelta', () => {
    it.each([
        [10, 30, 20],
        [30, 10, -20],
        [170, -170, 20],
        [-170, 170, -20],
        [0, 180, 180],
    ])('should turn from %d° to %d° by the short way (%d°)', (from, to, delta) => {
        expect(turnDelta(from, to)).toBeCloseTo(delta);
    });
});

/* CR-012 D131（設計稿第 21 版補二 knobDrag）：指針連續跟手指轉咗嘅角度，夾喺刻度頭尾之間 */
describe('knob turn', () => {
    it('should keep the pointer where it starts until the pointer moves round the knob', () => {
        expect(startTurn(angleOf(10)).pointerDeg).toBe(angleOf(10));
        expect(turnThrough(angleOf(10), [40])).toBe(angleOf(10));
    });

    it('should follow the finger by any angle, not a whole step at a time', () => {
        expect(turnThrough(angleOf(10), [0, STEP * 0.4])).toBeCloseTo(angleOf(10.4));
        expect(turnThrough(angleOf(10), [0, -STEP * 2.3])).toBeCloseTo(angleOf(7.7));
    });

    it('should follow a turn across the ±180° line of the screen angles', () => {
        expect(turnThrough(angleOf(10), [175, -175])).toBeCloseTo(angleOf(10) + 10);
    });

    it('should stop at ♥ and at the first disc instead of going round', () => {
        expect(turnThrough(angleOf(POSITIONS - 2), [0, STEP * 3])).toBe(TO_DEG);
        expect(turnThrough(angleOf(1), [0, -STEP * 3])).toBe(FROM_DEG);
    });

    // 到頭就停：轉過咗頭嘅角度唔儲起，一反方向擰指針即刻跟返
    it('should follow back at once after turning past an end', () => {
        expect(turnThrough(angleOf(POSITIONS - 1), [0, 90, 90 - STEP])).toBeCloseTo(
            angleOf(POSITIONS - 2),
        );
        expect(turnThrough(angleOf(0), [0, -90, -90 + STEP])).toBeCloseTo(angleOf(1));
    });

    it('should ignore the pointer while it is over the knob centre', () => {
        // 入咗中心再喺另一邊出返嚟：中間嗰段唔計
        expect(turnThrough(angleOf(10), [0, null, 120, 120 + STEP])).toBeCloseTo(angleOf(11));
    });

    it('should stay put when the scale has a single position', () => {
        const single = { fromDeg: TO_DEG, toDeg: TO_DEG };
        const turn = [0, 90].reduce(
            (state, deg) => moveTurn(state, deg, single),
            startTurn(TO_DEG),
        );
        expect(turn.pointerDeg).toBe(TO_DEG);
    });
});

/* 碟疊同左上碟名跟「最近嗰隻碟」；鬆手吸附去佢 */
describe('nearestIndex', () => {
    it.each([
        [angleOf(10), 10],
        [angleOf(10.4), 10],
        [angleOf(10.6), 11],
        [FROM_DEG, 0],
        [TO_DEG, POSITIONS - 1],
        [FROM_DEG - STEP * 5, 0],
        [TO_DEG + STEP * 5, POSITIONS - 1],
    ])('should take %f° to position %d', (deg, position) => {
        expect(nearestIndex(deg, RANGE, POSITIONS)).toBe(position);
    });

    it('should give the only position when there is one', () => {
        expect(nearestIndex(0, { fromDeg: TO_DEG, toDeg: TO_DEG }, 1)).toBe(0);
    });
});

describe('keyTarget', () => {
    it.each([
        ['ArrowRight', 5, 6],
        ['ArrowUp', 5, 6],
        ['ArrowLeft', 5, 4],
        ['ArrowDown', 5, 4],
        ['Home', 5, 0],
        ['End', 5, POSITIONS - 1],
        // D131：方向鍵到頭就停（唔再頭尾相接）
        ['ArrowRight', POSITIONS - 1, POSITIONS - 1],
        ['ArrowUp', POSITIONS - 1, POSITIONS - 1],
        ['ArrowLeft', 0, 0],
        ['ArrowDown', 0, 0],
        ['End', POSITIONS - 1, POSITIONS - 1],
        ['Home', 0, 0],
    ])('should move %s from position %d to %d', (key, current, target) => {
        expect(keyTarget(key, current, POSITIONS)).toBe(target);
    });

    it('should stay on the only position', () => {
        expect(keyTarget('ArrowRight', 0, 1)).toBe(0);
        expect(keyTarget('ArrowLeft', 0, 1)).toBe(0);
    });

    it('should leave other keys alone', () => {
        expect(keyTarget('a', 5, POSITIONS)).toBeNull();
        expect(keyTarget('Enter', 5, POSITIONS)).toBeNull();
    });
});
