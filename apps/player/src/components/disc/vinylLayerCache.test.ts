import { createVinylLayerCache, rasterizeSvg, svgDataUrl } from './vinylLayerCache';

const MARKUP = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>';
const OTHER = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"/>';
const SIZE = 1024;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/*
 * S-305：坑紋層每款只光柵化一次，所有碟共用嗰張圖。未砌好之前用同一份 SVG 做向量圖（樣一樣），
 * 砌好就換；砌唔到（例如冇 canvas）就一直用向量圖
 */
describe('createVinylLayerCache', () => {
    it('should give the vector image until the raster is ready, then the raster', async () => {
        const cache = createVinylLayerCache(() => Promise.resolve('blob:raster'));
        cache.prepare({ markup: MARKUP, size: SIZE });
        expect(cache.href(MARKUP)).toBe(svgDataUrl(MARKUP));
        await flush();
        expect(cache.href(MARKUP)).toBe('blob:raster');
    });

    // S-307：光柵大細跟裝置（由 request 帶入）
    it('should rasterise at the size the request asks for', async () => {
        const rasterize = vi.fn(() => Promise.resolve('blob:raster'));
        createVinylLayerCache(rasterize).prepare({ markup: MARKUP, size: SIZE });
        await flush();
        expect(rasterize).toHaveBeenCalledWith(MARKUP, SIZE);
    });

    it('should rasterise each layer once however many discs ask for it', async () => {
        const rasterize = vi.fn(() => Promise.resolve('blob:raster'));
        const cache = createVinylLayerCache(rasterize);
        [MARKUP, MARKUP, OTHER, MARKUP].forEach((markup) =>
            cache.prepare({ markup: markup, size: SIZE }),
        );
        await flush();
        cache.prepare({ markup: MARKUP, size: SIZE });
        expect(rasterize).toHaveBeenCalledTimes(2);
    });

    it('should tell the subscribers when a raster is ready and stop after unsubscribing', async () => {
        const cache = createVinylLayerCache(() => Promise.resolve('blob:raster'));
        const listener = vi.fn();
        const unsubscribe = cache.subscribe(listener);
        cache.prepare({ markup: MARKUP, size: SIZE });
        await flush();
        expect(listener).toHaveBeenCalledTimes(1);
        unsubscribe();
        cache.prepare({ markup: OTHER, size: SIZE });
        await flush();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should keep the vector image when rasterising fails', async () => {
        const cache = createVinylLayerCache(() => Promise.reject(new Error('no canvas')));
        cache.prepare({ markup: MARKUP, size: SIZE });
        await flush();
        expect(cache.href(MARKUP)).toBe(svgDataUrl(MARKUP));
    });
});

describe('svgDataUrl', () => {
    it('should encode the markup as an SVG data URL', () => {
        expect(svgDataUrl('<svg a="#b"/>')).toBe(
            `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg a="#b"/>')}`,
        );
    });
});

describe('rasterizeSvg', () => {
    afterEach(() => vi.unstubAllGlobals());

    const stubCanvas = (blob: Blob | null) => {
        const drawImage = vi.fn();
        const canvas = {
            width: 0,
            height: 0,
            getContext: () => ({ drawImage }),
            toBlob: (done: (value: Blob | null) => void) => done(blob),
        };
        vi.spyOn(document, 'createElement').mockReturnValueOnce(
            canvas as unknown as HTMLCanvasElement,
        );
        vi.stubGlobal(
            'Image',
            class {
                src = '';
                decode = () => Promise.resolve();
            },
        );
        vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:layer' });
        return { canvas, drawImage };
    };

    it('should draw the SVG into a square canvas and hand back an object URL of the PNG', async () => {
        const { canvas, drawImage } = stubCanvas(new Blob(['png']));
        await expect(rasterizeSvg(MARKUP, 64)).resolves.toBe('blob:layer');
        expect(canvas.width).toBe(64);
        expect(canvas.height).toBe(64);
        expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 64, 64);
    });

    it('should fail when the canvas gives no image', async () => {
        stubCanvas(null);
        await expect(rasterizeSvg(MARKUP, 64)).rejects.toThrow();
    });
});
