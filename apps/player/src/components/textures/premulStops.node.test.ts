// @vitest-environment node
import { formatColor, mixPremul, parseColor, PREMUL_STEPS, premulStops } from './premulStops';

/*
 * canvas 漸變喺未預乘 alpha 下插值（CSS 係預乘）：半透明黑 → 透明白之間會發灰。
 * 設計稿 realistic.js premulStops：相鄰色標之間補 PREMUL_STEPS − 1 個預乘中間色；透明色標借鄰居 RGB
 */
describe('parseColor', () => {
    it('should read hex, rgb and rgba colours as [r, g, b, a]', () => {
        expect(parseColor('#a9abad')).toEqual([169, 171, 173, 1]);
        expect(parseColor('rgba(255,255,255,.14)')).toEqual([255, 255, 255, 0.14]);
        expect(parseColor('rgb(1, 2, 3)')).toEqual([1, 2, 3, 1]);
    });
});

describe('formatColor', () => {
    it('should round the channels and keep three decimals of alpha', () => {
        expect(formatColor([63.75, 127.5, 191.25, 0.12345])).toBe('rgba(64,128,191,0.123)');
    });
});

describe('mixPremul', () => {
    it('should be fully transparent black when both ends are transparent', () => {
        expect(mixPremul([255, 0, 0, 0], [0, 0, 255, 0], 0.5)).toEqual([0, 0, 0, 0]);
    });

    it('should keep the colour of the opaque end while fading to transparent', () => {
        const mixed = mixPremul([10, 20, 30, 0.8], [255, 255, 255, 0], 0.5);
        [10, 20, 30, 0.4].forEach((value, i) => expect(mixed[i]).toBeCloseTo(value, 9));
    });
});

describe('premulStops', () => {
    it('should add PREMUL_STEPS − 1 stops between two stops', () => {
        expect(PREMUL_STEPS).toBe(4);
        expect(
            premulStops([
                ['#000000', 0],
                ['#ffffff', 1],
            ]),
        ).toEqual([
            ['rgba(0,0,0,1)', 0],
            ['rgba(64,64,64,1)', 0.25],
            ['rgba(128,128,128,1)', 0.5],
            ['rgba(191,191,191,1)', 0.75],
            ['rgba(255,255,255,1)', 1],
        ]);
    });

    it('should not go grey fading half-transparent black into transparent white', () => {
        expect(
            premulStops([
                ['rgba(0,0,0,.5)', 0],
                ['rgba(255,255,255,0)', 1],
            ]),
        ).toEqual([
            ['rgba(0,0,0,0.5)', 0],
            ['rgba(0,0,0,0.375)', 0.25],
            ['rgba(0,0,0,0.25)', 0.5],
            ['rgba(0,0,0,0.125)', 0.75],
            ['rgba(0,0,0,0)', 1],
            ['rgba(255,255,255,0)', 1],
        ]);
    });

    it('should split a transparent stop in two, borrowing the colour on each side', () => {
        const stops = premulStops([
            ['#ff0000', 0],
            ['rgba(0,0,0,0)', 0.5],
            ['#0000ff', 1],
        ]);
        expect(stops.filter(([, at]) => at === 0.5)).toEqual([
            ['rgba(255,0,0,0)', 0.5],
            ['rgba(0,0,255,0)', 0.5],
        ]);
    });

    it('should add nothing between two stops at the same place (a hard edge)', () => {
        const stops = premulStops([
            ['#ffffff', 0],
            ['#ffffff', 0.5],
            ['#000000', 0.5],
        ]);
        expect(stops).toHaveLength(6);
        expect(stops.slice(-2)).toEqual([
            ['rgba(255,255,255,1)', 0.5],
            ['rgba(0,0,0,1)', 0.5],
        ]);
    });
});
