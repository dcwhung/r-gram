import { act, render } from '@testing-library/react';
import { DEF } from '../metal/defIds';
import { TEXTURE_KEYS, TEXTURE_NAMES } from './recipes';
import { TEXTURE_FALLBACK } from './stops';
import { createTextureCache } from './textureCache';
import { TextureDefs } from './TextureDefs';
import { textureDefId } from './textureIds';

const DPR = 3;

/** 假畫圖：每款交返 blob:<名> */
const fakeCache = () =>
    createTextureCache((spec, size) => Promise.resolve(`blob:${spec.kind}-${size}`));

const renderDefs = (cache = fakeCache()) => {
    const { container } = render(
        <svg>
            <defs>
                <TextureDefs cache={cache} dpr={DPR} />
            </defs>
        </svg>,
    );
    return { cache, svg: container.querySelector('svg') as SVGSVGElement };
};

const paintAll = async (cache: ReturnType<typeof fakeCache>) => {
    await act(async () => {
        TEXTURE_KEYS.forEach((key) => cache.prepare(key, DPR));
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
};

/*
 * 紋理只喺共用 defs 放一次（id rt-<名>，單位圓 x −1、闊 2）；零件用 <use href="#rt-…">。
 * 未畫好之前同一個 id 係一個平色圓（唔閃白）
 */
describe('TextureDefs', () => {
    it('should hold a flat circle under each texture id until the texture is painted', () => {
        const { svg } = renderDefs();
        TEXTURE_NAMES.forEach((name) => {
            const fallback = svg.querySelector(`#${textureDefId(name)}`);
            expect(fallback?.tagName).toBe('circle');
            expect(fallback).toHaveAttribute('r', '1');
            expect(fallback).toHaveAttribute('fill', TEXTURE_FALLBACK[name]);
        });
        expect(svg.querySelector('image')).toBeNull();
    });

    it('should swap in a unit-circle image of the painted texture', async () => {
        const { cache, svg } = renderDefs();
        await paintAll(cache);
        TEXTURE_NAMES.forEach((name) => {
            const image = svg.querySelector(`#${textureDefId(name)}`);
            expect(image?.tagName).toBe('image');
            expect(image?.getAttribute('href')).toMatch(/^blob:disc-/);
            expect(image).toHaveAttribute('x', '-1');
            expect(image).toHaveAttribute('y', '-1');
            expect(image).toHaveAttribute('width', '2');
            expect(image).toHaveAttribute('height', '2');
            expect(image).toHaveAttribute('preserveAspectRatio', 'none');
        });
    });

    it('should tile the painted grain in a 256-unit pattern, empty until it is ready', async () => {
        const { cache, svg } = renderDefs();
        const pattern = svg.querySelector(`pattern#${DEF.grain}`);
        expect(pattern).toHaveAttribute('patternUnits', 'userSpaceOnUse');
        expect(pattern).toHaveAttribute('width', '256');
        expect(pattern).toHaveAttribute('height', '256');
        expect(pattern?.childElementCount).toBe(0);
        await paintAll(cache);
        const tile = pattern?.querySelector('image');
        expect(tile).toHaveAttribute('href', 'blob:grain-256');
        expect(tile).toHaveAttribute('width', '256');
        expect(tile).toHaveAttribute('height', '256');
    });

    it('should never put a data URL in the page', async () => {
        const { cache, svg } = renderDefs();
        await paintAll(cache);
        expect(svg.outerHTML).not.toContain('data:');
    });
});
