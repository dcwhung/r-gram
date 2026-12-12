import { PHONE_LAYOUT } from '../../stage/layouts';
import { DUO_PANE } from '../../stage/layouts/duoPane';
import { SQUARE } from '../../stage/layouts/square';
import { sideArm, sideFrame, sideOffset } from './armFrame';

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

    // CR-030（T-091c）：Duo 打開・橫右屏唱臂（SPLIT_DECK.arm）連形狀縮放 ARM_SCALE 0.857
    it('should scale the arm frame together with mirroring it', () => {
        expect(sideFrame({ x: 934, y: 362 }, { side: 'left', turnDeg: 39.2 }, 0.857)).toBe(
            'translate(934 362) rotate(39.2) scale(-0.857 0.857)',
        );
    });

    it('should give a scaled right-side arm an outer frame without mirroring it', () => {
        expect(sideFrame({ x: 935, y: 265 }, { side: 'right', turnDeg: 0 }, 0.81)).toBe(
            'translate(935 265) rotate(0) scale(0.81 0.81)',
        );
    });

    it('should leave an unscaled right-side arm without an outer frame', () => {
        expect(sideFrame({ x: 900, y: 330 }, { side: 'right', turnDeg: 0 }, 1)).toBeNull();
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

/*
 * 細唱片機嘅反向唱臂（D211）：軸心同泊位跟 `miniTurntable.arm`，形狀縮放有就跟佢（W-175：HomeView 設計稿 miniArm()
 * 用 HV_SCALE = 350 / 700，唔跟大唱臂嘅 0.6）；冇就跟大唱臂（手機 1、Duo 0.81，唔變）
 */
describe('sideArm', () => {
    it('should draw the HomeView mini arm at the disc scale of the mockup', () => {
        expect(sideArm(SQUARE.arm, SQUARE.miniTurntable.arm).scale).toBe(350 / 700);
        expect(SQUARE.arm.scale).toBe(0.6);
    });

    it('should keep the main arm scale for the phone and the Duo pane', () => {
        expect(sideArm(PHONE_LAYOUT.arm, PHONE_LAYOUT.miniTurntable.arm).scale).toBeUndefined();
        expect(sideArm(DUO_PANE.arm, DUO_PANE.miniTurntable.arm).scale).toBe(0.81);
    });

    it('should take the pivot and park angle of the side layout', () => {
        const { pivot, parkDeg } = SQUARE.miniTurntable.arm;
        expect(sideArm(SQUARE.arm, SQUARE.miniTurntable.arm)).toMatchObject({
            x: pivot.x,
            y: pivot.y,
            parkDeg,
        });
    });
});
