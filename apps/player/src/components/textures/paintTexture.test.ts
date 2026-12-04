import { grainTileMarkup } from './grainTile';
import { paintLayers, paintTexture, type TextureContext } from './paintTexture';
import { premulStops } from './premulStops';
import { conicStartRad, TEXTURE_SPECS } from './recipes';
import { TEX_ALU } from './stops';

type Call = readonly unknown[];

/** 記低每個動作嘅假 2D context（jsdom 冇 canvas） */
const recordingContext = () => {
    const calls: Call[] = [];
    const gradient =
        (kind: string) =>
        (...args: unknown[]) => {
            const stops: [number, string][] = [];
            calls.push([kind, ...args, stops]);
            return { addColorStop: (at: number, color: string) => stops.push([at, color]) };
        };
    const record =
        (name: string) =>
        (...args: unknown[]) =>
            calls.push([name, ...args]);
    const context = {
        set fillStyle(value: unknown) {
            calls.push(['fillStyle', typeof value === 'string' ? value : 'gradient']);
        },
        set globalCompositeOperation(value: string) {
            calls.push(['composite', value]);
        },
        createConicGradient: gradient('conic'),
        createRadialGradient: gradient('radial'),
        fillRect: record('fillRect'),
        save: record('save'),
        restore: record('restore'),
        beginPath: record('beginPath'),
        arc: record('arc'),
        clip: record('clip'),
        fill: record('fill'),
    };
    return { calls, context: context as unknown as TextureContext };
};

const SIZE = 512;
const CENTRE = SIZE / 2;

describe('paintLayers', () => {
    /* 設計稿試過：唔先設實色，destination-in 會沿用最後一層漸變做 alpha，邊位變半透明 */
    it('should cut the texture to a circle with solid black, not the last gradient', () => {
        const { calls, context } = recordingContext();
        paintLayers(context, TEXTURE_SPECS.alu, SIZE);
        expect(calls.slice(-5)).toEqual([
            ['composite', 'destination-in'],
            ['fillStyle', '#000'],
            ['beginPath'],
            ['arc', CENTRE, CENTRE, CENTRE, 0, Math.PI * 2],
            ['fill'],
        ]);
    });

    it('should paint a conic layer from its CSS start angle with premultiplied stops', () => {
        const { calls, context } = recordingContext();
        paintLayers(context, TEXTURE_SPECS.alu, SIZE);
        const [, start, x, y, stops] = calls.find(([name]) => name === 'conic') ?? [];
        expect(start).toBeCloseTo(conicStartRad(35), 9);
        expect([x, y]).toEqual([CENTRE, CENTRE]);
        expect(stops).toEqual(premulStops(TEX_ALU).map(([color, at]) => [at, color]));
        expect(calls).toContainEqual(['fillRect', 0, 0, SIZE, SIZE]);
    });

    it('should scale a radial layer from the texture radius and clip it when asked', () => {
        const { calls, context } = recordingContext();
        const spec = {
            kind: 'disc' as const,
            px: SIZE,
            radius: 100,
            layers: [
                {
                    kind: 'radial' as const,
                    stops: [
                        ['#000000', 0],
                        ['#ffffff', 50],
                    ] as const,
                    clip: 40,
                },
            ],
        };
        paintLayers(context, spec, SIZE);
        const k = CENTRE / 100;
        expect(calls.slice(0, 4)).toEqual([
            ['save'],
            ['beginPath'],
            ['arc', CENTRE, CENTRE, 40 * k, 0, Math.PI * 2],
            ['clip'],
        ]);
        const radial = calls.find(([name]) => name === 'radial') ?? [];
        expect(radial.slice(1, 7)).toEqual([CENTRE, CENTRE, 0, CENTRE, CENTRE, 50 * k]);
        expect(calls).toContainEqual(['restore']);
    });

    it('should clamp the stop positions into 0 to 1', () => {
        const { calls, context } = recordingContext();
        paintLayers(context, TEXTURE_SPECS.vinyl, SIZE);
        const positions = calls
            .filter(([name]) => name === 'conic' || name === 'radial')
            .flatMap((call) => (call.at(-1) as [number, string][]).map(([at]) => at));
        expect(positions.every((at) => at >= 0 && at <= 1)).toBe(true);
    });
});

describe('paintTexture', () => {
    // tests/setup.ts：jsdom 嘅 getContext 交 null（好似冇 canvas 嘅瀏覽器）→ 用平色頂住
    it('should fail when the browser has no 2D canvas', async () => {
        await expect(paintTexture(TEXTURE_SPECS.alu, SIZE)).rejects.toThrow();
    });
});

/* 設計稿 rsGrain：feTurbulence 每格跑；app 改為預先畫一塊 256 px tile（R-043） */
describe('grainTileMarkup', () => {
    it('should draw stitched fractal noise in the warm grain colour of the design', () => {
        const markup = grainTileMarkup(128);
        expect(markup).toContain('viewBox="0 0 256 256"');
        expect(markup).toContain('width="128"');
        expect(markup).toContain('type="fractalNoise"');
        expect(markup).toContain('baseFrequency="0.619"');
        expect(markup).toContain('numOctaves="2"');
        expect(markup).toContain('seed="11"');
        expect(markup).toContain('stitchTiles="stitch"');
        expect(markup).toContain(
            'values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 1.3 -0.5"',
        );
    });
});
