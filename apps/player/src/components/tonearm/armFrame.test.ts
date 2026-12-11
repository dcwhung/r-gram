import { sideFrame, sideOffset } from './armFrame';

/*
 * CR-026 D213、D214：反向唱臂（J 頭向左）外層 = 軸心、轉 turnDeg、左右反轉。
 * 喺外層入面嘅位移要先換算，畫面上先會照舊向左下（光源右上）
 */
describe('sideFrame', () => {
    it('should leave the right-side arm without an outer frame', () => {
        expect(sideFrame({ x: 900, y: 330 }, { side: 'right', turnDeg: 0 })).toBeNull();
    });

    it('should place, turn and mirror the left-side arm around its pivot', () => {
        expect(sideFrame({ x: 1608, y: 512 }, { side: 'left', turnDeg: 40 })).toBe(
            'translate(1608 512) rotate(40) scale(-1 1)',
        );
    });
});

describe('sideOffset', () => {
    it('should keep a screen offset as it is for the right-side arm', () => {
        expect(sideOffset({ x: -11, y: 8 }, { side: 'right', turnDeg: 0 })).toEqual({
            x: -11,
            y: 8,
        });
    });

    // 外層係 rotate(40) scale(-1 1)：入面嘅位移 = 反轉（轉返 −40°（位移））→ 畫面上返到 (−11, 8)
    it('should turn back and mirror a screen offset for the left-side arm', () => {
        const inner = sideOffset({ x: -11, y: 8 }, { side: 'left', turnDeg: 40 });
        expect(inner.x).toBeCloseTo(3.2842, 4);
        expect(inner.y).toBeCloseTo(13.199, 4);
        const rad = (40 * Math.PI) / 180;
        const back = {
            x: -inner.x * Math.cos(rad) - inner.y * Math.sin(rad),
            y: -inner.x * Math.sin(rad) + inner.y * Math.cos(rad),
        };
        expect(back.x).toBeCloseTo(-11, 6);
        expect(back.y).toBeCloseTo(8, 6);
    });
});
