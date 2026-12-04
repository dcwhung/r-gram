// @vitest-environment node
import { conicStartRad, TEXTURE_KEYS, TEXTURE_NAMES, TEXTURE_SPECS } from './recipes';
import { repeatStops } from './repeatStops';
import {
    TEX_ALU,
    TEX_HAIR,
    TEX_KNURL,
    TEX_PLATTER,
    TEX_SHADE,
    TEX_SHEEN,
    TEXTURE_PX,
    TRACK_GAPS,
    VINYL_PX,
} from './stops';

const FULL_TURN = 360;

/* 設計稿 realistic.js buildRealTextures：每款紋理由底畫到面嘅層（CSS background 次序相反） */
describe('texture recipes', () => {
    it('should have the six textures of the design and the grain tile', () => {
        expect(TEXTURE_NAMES).toEqual(['alu', 'shadeAlu', 'knurl', 'armBase', 'platter', 'vinyl']);
        expect(TEXTURE_KEYS).toEqual([...TEXTURE_NAMES, 'grain']);
    });

    it('should paint the small parts at 512 px and the platter and vinyl at 1400 px (dpr 3)', () => {
        expect(TEXTURE_PX).toEqual({ small: 512, big: 1400, grain: 256 });
        (['alu', 'shadeAlu', 'knurl', 'armBase'] as const).forEach((name) =>
            expect(TEXTURE_SPECS[name].px).toBe(512),
        );
        expect(TEXTURE_SPECS.platter.px).toBe(1400);
        expect(TEXTURE_SPECS.vinyl.px).toBe(1400);
        expect(TEXTURE_SPECS.grain).toEqual({ kind: 'grain', px: 256 });
    });

    it('should brush aluminium from 35° with hairlines on top', () => {
        expect(TEXTURE_SPECS.alu).toMatchObject({
            kind: 'disc',
            layers: [
                { kind: 'conic', from: 35, stops: TEX_ALU },
                {
                    kind: 'conic',
                    from: 0,
                    stops: repeatStops(TEX_HAIR.period, TEX_HAIR.points, FULL_TURN),
                },
            ],
        });
    });

    it('should shade the aluminium and the knurl from 20°', () => {
        expect(TEXTURE_SPECS.shadeAlu).toMatchObject({
            layers: [
                { kind: 'conic', from: 35, stops: TEX_ALU },
                { kind: 'conic', from: 20, stops: TEX_SHADE },
            ],
        });
        expect(TEXTURE_SPECS.knurl).toMatchObject({
            layers: [
                {
                    kind: 'conic',
                    from: 0,
                    stops: repeatStops(TEX_KNURL.period, TEX_KNURL.points, FULL_TURN),
                },
                { kind: 'conic', from: 20, stops: TEX_SHADE },
            ],
        });
    });

    it('should turn the platter rim from 300° and put the lip on its edge (R 260.7)', () => {
        const platter = TEXTURE_SPECS.platter;
        expect(platter).toMatchObject({ radius: 260.7 });
        expect(platter.kind === 'disc' && platter.layers[0]).toEqual({
            kind: 'conic',
            from: 300,
            stops: TEX_PLATTER,
        });
        expect(platter.kind === 'disc' && platter.layers.at(-1)?.stops.at(-1)).toEqual([
            'rgba(40,40,42,.8)',
            260.7,
        ]);
    });

    it('should build the vinyl from a farthest-corner base to the inner gloss (R 254.7)', () => {
        const vinyl = TEXTURE_SPECS.vinyl;
        if (vinyl.kind !== 'disc') throw new Error('vinyl is a disc texture');
        const corner = VINYL_PX.r * Math.SQRT2;
        expect(vinyl.radius).toBe(254.7);
        expect(vinyl.layers).toHaveLength(10);
        expect(vinyl.layers[0]).toEqual({
            kind: 'radial',
            stops: [
                ['#1b1b1d', 0],
                ['#0c0c0d', corner * 0.55],
                ['#060607', corner],
            ],
        });
        expect(vinyl.layers[1]).toEqual({ kind: 'conic', from: 0, stops: TEX_SHEEN });
        // 內圈光面（R 100.5）三層都裁喺內圈入面
        expect(vinyl.layers.filter((layer) => layer.clip === VINYL_PX.inner)).toHaveLength(3);
    });

    it('should cut the five track gaps of the design', () => {
        const vinyl = TEXTURE_SPECS.vinyl;
        if (vinyl.kind !== 'disc') throw new Error('vinyl is a disc texture');
        const gaps = vinyl.layers[5];
        expect(TRACK_GAPS).toEqual([119, 151, 178, 208, 232]);
        expect(gaps?.stops).toHaveLength(TRACK_GAPS.length * 4);
        expect(gaps?.stops.slice(0, 4)).toEqual([
            ['rgba(0,0,0,0)', 118.6],
            ['rgba(0,0,0,.8)', 119],
            ['rgba(255,255,255,.08)', 119.9],
            ['rgba(0,0,0,0)', 120.4],
        ]);
    });

    it('should keep the sheen as fractions of a turn', () => {
        expect(TEX_SHEEN).toHaveLength(20);
        expect(TEX_SHEEN[0]).toEqual(['rgba(255,255,255,.13)', 0]);
        expect(TEX_SHEEN[4]).toEqual(['rgba(255,255,255,.42)', 57 / FULL_TURN]);
        expect(TEX_SHEEN.at(-1)).toEqual(['rgba(255,255,255,.13)', 1]);
    });
});

/* CSS conic-gradient 0° 喺 12 點；canvas createConicGradient 0 喺 3 點 */
describe('conicStartRad', () => {
    it('should turn a CSS conic start angle into a canvas one', () => {
        expect(conicStartRad(90)).toBe(0);
        expect(conicStartRad(0)).toBeCloseTo(-Math.PI / 2, 9);
        expect(conicStartRad(35)).toBeCloseTo((-55 * Math.PI) / 180, 9);
    });
});
