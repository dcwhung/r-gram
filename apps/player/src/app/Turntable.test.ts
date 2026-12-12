import { PHONE_LAYOUT } from '../stage/layouts';
import { DUO_PANE } from '../stage/layouts/duoPane';
import { SQUARE } from '../stage/layouts/square';
import { isLowerHalf } from './Turntable';

/*
 * 螺絲分兩組（FR-039）：上半嘅貼頂、下半（左下）嘅跟唱片機貼底。分界用手機設計高度一半（960）；
 * T-166b：Duo 闔上・直（高 1552）嘅螺絲喺 62 同 1490，一樣分得啱
 */
describe('isLowerHalf', () => {
    it.each([
        ['phone', PHONE_LAYOUT],
        ['duoPane', DUO_PANE],
    ] as const)('should put only the bottom-left screw of %s with the machine', (_id, layout) => {
        const [topLeft, bottomLeft, topRight] = layout.screws.points;
        expect(layout.screws.points.filter(isLowerHalf)).toEqual([bottomLeft]);
        expect([topLeft, topRight].some((point) => point && isLowerHalf(point))).toBe(false);
    });

    /*
     * T-093b：HomeView（高 1080）嘅螺絲喺左上、右上、右下（設計稿 SCREWS，離邊 40）：分界照用手機 960 都啱，
     * 右下（1040）跟唱片機、上面兩粒（40）跟貼頂組
     */
    it('should put only the bottom-right screw of square with the machine', () => {
        const [topLeft, topRight, bottomRight] = SQUARE.screws.points;
        expect(SQUARE.screws.points.filter(isLowerHalf)).toEqual([bottomRight]);
        expect([topLeft, topRight].some((point) => point && isLowerHalf(point))).toBe(false);
    });
});
