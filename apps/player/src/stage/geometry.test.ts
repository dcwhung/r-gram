import {
    armCentreYAt,
    armScreenDeg,
    heartHitPoint,
    heartPoint,
    heldColumnBottom,
    heldRowHitLeft,
    heldRowHitRight,
    miniHitBox,
    miniLabelX,
    miniScale,
    miniTitleMaxWidth,
    orbitCentre,
    orbitPose,
    orbitTransform,
    platterLeftAt,
    polar,
    positionsFor,
    scaleAngle,
    stackPositionAt,
} from './geometry';
import { px } from '../components/svgNumber';
import { DUO_OPEN_PORTRAIT } from './layouts/duoOpenPortrait';
import { PHONE_LAYOUT } from './layouts/phone';
import { SQUARE } from './layouts/square';

const { knob, scale, dial } = PHONE_LAYOUT;
const angleOf = (point: { x: number; y: number }) =>
    (Math.atan2(point.y - knob.y, point.x - knob.x) * 180) / Math.PI;
/** 角度化做 0–360，等 376.25° 同 16.25° 比得 */
const normalised = (deg: number) => ((deg % 360) + 360) % 360;

describe('geometry helpers', () => {
    it('should follow the tonearm centre line from its pivot at a given angle', () => {
        const { arm } = PHONE_LAYOUT;
        expect(armCentreYAt(PHONE_LAYOUT, arm.parkDeg, arm.x)).toBeCloseTo(arm.y);
        // 176°：向左伸、慢慢向下（y 向下）
        expect(armCentreYAt(PHONE_LAYOUT, 176, 470)).toBeCloseTo(
            330 + 430 * Math.tan((4 * Math.PI) / 180),
        );
    });

    /*
     * 唱臂外層（components/tonearm/armFrame sideFrame：rotate(turnDeg) scale(±1 1)）：主畫面角度唔變；
     * 反向唱臂（`left`）先左右反轉（180° − 角度）再轉 turnDeg（T-093b：HomeView 泊位喺畫面上向下）
     */
    it('should turn a tonearm angle into the screen angle through the side frame', () => {
        expect(armScreenDeg(PHONE_LAYOUT, 176)).toBe(176);
        const { arm } = DUO_OPEN_PORTRAIT;
        expect(armScreenDeg(DUO_OPEN_PORTRAIT, arm.parkDeg)).toBeCloseTo(180 - 131.5 + 39.2);
    });

    it('should convert polar to stage coordinates with y pointing down', () => {
        const [right, down] = [polar({ x: 10, y: 20 }, 5, 0), polar({ x: 10, y: 20 }, 5, 90)];
        expect(right.x).toBeCloseTo(15);
        expect(right.y).toBeCloseTo(20);
        expect(down.x).toBeCloseTo(10);
        expect(down.y).toBeCloseTo(25);
    });

    it('should find the left edge of the platter at a given height', () => {
        const { disc, platter } = PHONE_LAYOUT;
        expect(platterLeftAt(PHONE_LAYOUT, disc.y)).toBeCloseTo(disc.x - platter.r);
        expect(Math.round(platterLeftAt(PHONE_LAYOUT, 1784))).toBe(531);
    });
});

/* CR-003 決定 2：刻度弧固定（185° 至 376.25°），格數 = 專輯數 + 1，專輯平均分佈，♥ 永遠喺弧尾 */
describe('scale arc', () => {
    it('should count one position per album plus the heart', () => {
        expect(positionsFor(17)).toBe(18);
        expect(positionsFor(0)).toBe(1);
    });

    // CR-013 D141：冇收藏 = 冇 ♥ 格：真碟鋪滿成條弧，最後一隻喺弧尾
    it('should count the albums only without the heart and spread them over the whole arc', () => {
        const positions = positionsFor(17, false);
        expect(positions).toBe(17);
        expect(scaleAngle(PHONE_LAYOUT, 0, positions)).toBe(185);
        expect(scaleAngle(PHONE_LAYOUT, 16, positions)).toBe(376.25);
    });

    it('should keep the arc fixed and spread 17 albums 11.25° apart as in the mockup', () => {
        const positions = positionsFor(17);
        expect(scaleAngle(PHONE_LAYOUT, 0, positions)).toBe(185);
        expect(scaleAngle(PHONE_LAYOUT, 1, positions)).toBeCloseTo(196.25);
        expect(scaleAngle(PHONE_LAYOUT, 17, positions)).toBe(376.25);
    });

    it.each([1, 4, 9, 24, 30])(
        'should start at the arc start, end at the arc end and space evenly for %i albums',
        (albums) => {
            const positions = positionsFor(albums);
            const step = (scale.toDeg - scale.fromDeg) / albums;
            const angles = Array.from({ length: positions }, (_, pos) =>
                scaleAngle(PHONE_LAYOUT, pos, positions),
            );
            expect(angles[0]).toBe(scale.fromDeg);
            expect(angles.at(-1)).toBeCloseTo(scale.toDeg);
            angles.slice(1).forEach((angle, index) => {
                expect(angle - (angles[index] ?? 0)).toBeCloseTo(step);
            });
        },
    );

    // 冇專輯：刻度上面只有 ♥（Functional Spec §CR-003「刻度弧」）
    it('should put the only position at the arc end when there are no albums', () => {
        expect(scaleAngle(PHONE_LAYOUT, 0, positionsFor(0))).toBe(scale.toDeg);
    });

    it('should put the heart just outside the arc end and slide it out to the letters', () => {
        const closed = heartPoint(PHONE_LAYOUT, 0);
        const open = heartPoint(PHONE_LAYOUT, 1);
        expect(Math.hypot(closed.x - knob.x, closed.y - knob.y)).toBeCloseTo(
            scale.long + scale.heartGap,
        );
        expect(Math.hypot(open.x - knob.x, open.y - knob.y)).toBeCloseTo(dial.letters);
        expect(normalised(angleOf(closed))).toBeCloseTo(normalised(scale.toDeg));
        expect(normalised(angleOf(heartHitPoint(PHONE_LAYOUT)))).toBeCloseTo(
            normalised(scale.toDeg),
        );
    });
});

/*
 * 轉碟時其他碟沿弧線排（設計稿 discPose()）。第 22 版補二、補三（T-129）：每隻碟同而家隻碟一樣大（scale 1）、
 * 每隻隔 56°、前 1 隻後 2 隻；位置寫做圍住弧心轉（orbitTransform），碟疊位置可以係小數（擰緊跟手指）
 */
describe('orbitPose', () => {
    const { disc, orbit } = PHONE_LAYOUT;

    it('should keep the selected disc on the platter at full size', () => {
        for (const open of [true, false]) {
            expect(orbitPose(PHONE_LAYOUT, 0, open)).toEqual({
                angle: orbit.startDeg,
                scale: 1,
                opacity: 1,
                veil: 0,
            });
        }
        const centre = orbitCentre(PHONE_LAYOUT, orbit.startDeg);
        expect(centre.x).toBeCloseTo(disc.x, 6);
        expect(centre.y).toBeCloseTo(disc.y, 6);
    });

    it('should place the next disc on the arc, full size and veiled, once the dial is open', () => {
        expect(orbitPose(PHONE_LAYOUT, 1, true)).toEqual({
            angle: orbit.startDeg + 56,
            scale: 1,
            opacity: 1,
            veil: 0.42,
        });
    });

    // 補二：全大嘅鄰碟中心離而家隻碟 2 × 1000 × sin 28° ≈ 939 ≥ 碟半徑 700 + 圓標 233：圓標同壓碟唔會俾遮住
    it('should keep the neighbours off the label of the selected disc', () => {
        const label = disc.r * PHONE_LAYOUT.discStyles.vinylLabel.label;
        for (const offset of [-1, 1]) {
            const pose = orbitPose(PHONE_LAYOUT, offset, true);
            const centre = orbitCentre(PHONE_LAYOUT, pose.angle);
            const gap = Math.hypot(centre.x - disc.x, centre.y - disc.y);
            expect(gap).toBeGreaterThanOrEqual(disc.r + label);
        }
    });

    it('should spread the discs further out and hide them while the dial is closed', () => {
        const pose = orbitPose(PHONE_LAYOUT, -1, false);
        expect(pose.angle).toBeCloseTo(-48 - 56 * 1.9);
        expect(pose.opacity).toBe(0);
    });

    it.each([-2, 3])('should keep the disc %d places away hidden even when open', (offset) => {
        expect(orbitPose(PHONE_LAYOUT, offset, true).opacity).toBe(0);
    });

    it.each([-1, 2])('should show the disc %d places away when open', (offset) => {
        expect(orbitPose(PHONE_LAYOUT, offset, true).opacity).toBe(1);
    });

    // 補三：擰緊時碟疊位置係小數：角度、白紗跟住插值；碟疊兩頭按小數距離淡出
    it.each([
        [0.5, -48 + 28, 1, 0.21],
        [-0.25, -48 - 14, 1, 0.105],
        [2.5, -48 + 140, 0.5, 0.42],
        [-1.5, -48 - 84, 0.5, 0.42],
    ])('should follow a fractional stack position %d', (offset, angle, opacity, veil) => {
        const pose = orbitPose(PHONE_LAYOUT, offset, true);
        expect(pose.angle).toBeCloseTo(angle, 6);
        expect(pose.opacity).toBeCloseTo(opacity, 6);
        expect(pose.veil).toBeCloseTo(veil, 6);
        expect(pose.scale).toBe(1);
    });

    it('should fade a disc partly off the platter while the dial is closed', () => {
        expect(orbitPose(PHONE_LAYOUT, 0.25, false).opacity).toBeCloseTo(0.75, 6);
    });
});

/* 補三：沿弧線行嘅 transform：translate(弧心) rotate(θ) translate(半徑) rotate(−θ) scale，CSS 逐個 function 插值 */
describe('orbitTransform', () => {
    const { orbit } = PHONE_LAYOUT;

    it('should turn round the arc centre so that CSS keeps every frame on the arc', () => {
        const pivotAt = polar(PHONE_LAYOUT.disc, -orbit.r, orbit.startDeg);
        expect(orbitTransform(PHONE_LAYOUT, 8, 1)).toBe(
            `translate(${px(pivotAt.x)}px, ${px(pivotAt.y)}px) rotate(8deg) translate(1000px, 0px) rotate(-8deg) scale(1)`,
        );
    });

    it('should keep two decimals of the angle', () => {
        expect(orbitTransform(PHONE_LAYOUT, -62.345, 1)).toContain('rotate(-62.35deg)');
        expect(orbitTransform(PHONE_LAYOUT, -62.345, 1)).toContain('rotate(62.35deg)');
    });
});

/* 補三：指針角度 → 碟疊位置（小數）：喺相鄰兩隻碟嘅刻度角度之間線性插值；去到頭尾就停（設計稿 stackPosAt） */
describe('stackPositionAt', () => {
    const positions = 22;

    it.each([
        [scale.fromDeg, 0],
        [scale.toDeg, 21],
        [
            (scaleAngle(PHONE_LAYOUT, 10, positions) + scaleAngle(PHONE_LAYOUT, 11, positions)) / 2,
            10.5,
        ],
        [scale.fromDeg - 30, 0],
        [scale.toDeg + 30, 21],
    ])('should map the pointer at %d° to stack position %d', (deg, position) => {
        expect(stackPositionAt(PHONE_LAYOUT, deg, positions)).toBeCloseTo(position, 6);
    });

    it('should stay on the only disc when there is one', () => {
        expect(stackPositionAt(PHONE_LAYOUT, 250, 1)).toBe(0);
    });
});

/* T-048：細唱片機（設計稿第 18 版 miniTurntable()） */
describe('mini turntable geometry', () => {
    it('should scale the turntable by MINI.r / PLATTER.r', () => {
        expect(miniScale(PHONE_LAYOUT)).toBeCloseTo(120 / 716);
    });

    // hitRect(MINI.x − hitPad / 2, MINI.y, 2r + hitPad, 2r)：以中心計
    it('should cover the disc and the text on its left with one touch target', () => {
        expect(miniHitBox(PHONE_LAYOUT)).toEqual({ left: 478, top: 202, right: 1018, bottom: 442 });
    });

    it('should right-align the two lines of text at MINI.x − MINI.r − labelGap', () => {
        expect(miniLabelX(PHONE_LAYOUT)).toBe(750);
    });

    // B-083 ④：歌名由 750（CR-026：MINI.x 898）向左用到 MINI.titleLeft（330）
    it('should give the mini title the width from titleLeft to the label edge', () => {
        expect(miniTitleMaxWidth(PHONE_LAYOUT)).toBe(420);
    });
});

/* T-049：拎住嘅碟嘅歌單欄（設計稿第 18 版 panelMetrics()、trackPanel()） */
describe('held track column geometry', () => {
    it('should end the column lower while the dial is open (no small buttons then)', () => {
        expect(heldColumnBottom(PHONE_LAYOUT, true)).toBe(1470);
        expect(heldColumnBottom(PHONE_LAYOUT, false)).toBe(1290);
    });

    // 欄底避開嘅字母盤同旋鈕貼底：高身手機跟住向下移，見到多幾行
    it('should move the bottom down with the bottom group on a tall phone', () => {
        expect(heldColumnBottom(PHONE_LAYOUT, false, 120)).toBe(1410);
    });

    // 設計稿：每行透明範圍 width = right + 20（擋住碟面）
    it('should cover the whole row to a little past the right edge of the text', () => {
        expect(heldRowHitRight(PHONE_LAYOUT)).toBe(620);
    });

    // 手機由畫面左邊起；HomeView 由位置條起（設計稿 W-107，T-093c）
    it('should start the row touch area at the screen edge unless the layout moves it', () => {
        expect(heldRowHitLeft(PHONE_LAYOUT)).toBe(0);
        expect(heldRowHitLeft(SQUARE)).toBe(SQUARE.heldTracks.bar.x);
    });
});
