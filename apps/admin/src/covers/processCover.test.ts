import { COVER_SIDE_PX, IMAGE_MAX_BYTES, NEUTRAL_ACCENT, THUMB_SIDE_PX } from '@r-gram/catalog';
import { CoverError } from './coverError';
import { SOURCE_MAX_EDGE_PX } from './limits';
import { processCover, type ImageTools, type RenderRequest } from './processCover';

const RED = [255, 0, 0, 255];

interface FakeOptions {
    width?: number;
    height?: number;
    decodeFails?: boolean;
    renderFails?: boolean;
    outputBytes?: number;
}

/** 假 canvas：記低每次畫咩，回指定大細嘅 WebP；thumb 嘅 pixel 係純紅 */
const fakeTools = ({
    width = 1600,
    height = 1200,
    decodeFails = false,
    renderFails = false,
    outputBytes = 10,
}: FakeOptions = {}) => {
    const renders: RenderRequest[] = [];
    const close = vi.fn();
    const tools: ImageTools = {
        decode: async () => {
            if (decodeFails) throw new Error('bad image');
            return { width, height, close };
        },
        render: async (_image, request) => {
            if (renderFails) throw new Error('no canvas');
            renders.push(request);
            const blob = new Blob([new Uint8Array(outputBytes)], { type: 'image/webp' });
            return { blob, pixels: request.withPixels ? RED.concat(RED) : undefined };
        },
    };
    return { tools, renders, close };
};

const SOURCE = new Blob(['jpeg'], { type: 'image/jpeg' });

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR_DATA_BYTES = 13;
const UINT32_BYTES = 4;
const BYTE_BITS = 8;
const BYTE_MASK = 0xff;

const uint32 = (value: number) =>
    Array.from(
        { length: UINT32_BYTES },
        (_, index) => (value >>> ((UINT32_BYTES - 1 - index) * BYTE_BITS)) & BYTE_MASK,
    );

/** 得檔頭嘅 PNG（signature + IHDR）：夠讀闊高，decode 唔到 */
const pngHeader = (width: number, height: number) =>
    new Blob([
        new Uint8Array([
            ...PNG_SIGNATURE,
            ...uint32(IHDR_DATA_BYTES),
            ...[...'IHDR'].map((char) => char.charCodeAt(0)),
            ...uint32(width),
            ...uint32(height),
            ...new Array<number>(IHDR_DATA_BYTES - 2 * UINT32_BYTES).fill(0),
        ]),
    ]);

/** 得 SOI 同 SOF0 嘅 JPEG：夠讀闊高 */
const jpegHeader = (width: number, height: number) =>
    new Blob([
        new Uint8Array([
            0xff,
            0xd8,
            0xff,
            0xc0,
            0x00,
            0x11,
            0x08,
            height >> BYTE_BITS,
            height & BYTE_MASK,
            width >> BYTE_BITS,
            width & BYTE_MASK,
            0x03,
            0x01,
            0x22,
            0x00,
            0x02,
            0x11,
            0x01,
            0x03,
            0x11,
            0x01,
        ]),
    ]);

describe('processCover', () => {
    it('should render the centred square at both sizes and take the accent from the thumb', async () => {
        const { tools, renders, close } = fakeTools();
        const result = await processCover(SOURCE, tools, { accent: true });
        expect(renders).toEqual([
            { crop: { x: 200, y: 0, side: 1200 }, side: COVER_SIDE_PX, withPixels: false },
            { crop: { x: 200, y: 0, side: 1200 }, side: THUMB_SIDE_PX, withPixels: true },
        ]);
        expect(result).toMatchObject({
            accent: '#ff0000',
            notSquare: true,
            upscaled: false,
            source: { width: 1600, height: 1200 },
        });
        expect(result.cover.type).toBe('image/webp');
        expect(close).toHaveBeenCalledOnce();
    });

    // W-061（D50）：細過 1200 嘅來源放大到啱啱 1200（唔係照原大細出）
    it('should enlarge a source smaller than the cover side to exactly the cover side', async () => {
        const { tools, renders } = fakeTools({ width: 640, height: 640 });
        const result = await processCover(SOURCE, tools, { accent: true });
        expect(renders.map(({ crop, side }) => [crop.side, side])).toEqual([
            [640, COVER_SIDE_PX],
            [640, THUMB_SIDE_PX],
        ]);
        expect(result.upscaled).toBe(true);
    });

    it('should not compute an accent for the second cover', async () => {
        const { tools, renders } = fakeTools({ width: 640, height: 640 });
        const result = await processCover(SOURCE, tools, { accent: false });
        expect(result.accent).toBeUndefined();
        expect(result.upscaled).toBe(true);
        expect(renders.every(({ withPixels }) => !withPixels)).toBe(true);
    });

    it('should fall back to the neutral accent when the canvas gives no pixels', async () => {
        const { tools } = fakeTools();
        const render: ImageTools['render'] = async (image, request) => ({
            ...(await tools.render(image, request)),
            pixels: undefined,
        });
        const result = await processCover(SOURCE, { ...tools, render }, { accent: true });
        expect(result.accent).toBe(NEUTRAL_ACCENT);
    });

    it.each([
        [{ decodeFails: true }, 'COVER_DECODE_FAILED'],
        [{ width: SOURCE_MAX_EDGE_PX + 1 }, 'COVER_SOURCE_TOO_LARGE'],
        [{ renderFails: true }, 'COVER_ENCODE_FAILED'],
        [{ outputBytes: IMAGE_MAX_BYTES + 1 }, 'COVER_OUTPUT_TOO_LARGE'],
    ] as const)('should fail with a cover error code (%o → %s)', async (options, code) => {
        const { tools } = fakeTools(options);
        const error = await processCover(SOURCE, tools, { accent: true }).catch(
            (caught: unknown) => caught,
        );
        expect(error).toBeInstanceOf(CoverError);
        expect(error).toMatchObject({ code });
    });

    // B-092 ④（S-229）：檔頭已經講明太大就唔 decode（decode 先食記憶體）
    it.each([
        ['PNG', pngHeader(SOURCE_MAX_EDGE_PX + 1, 1)],
        ['JPEG', jpegHeader(1, SOURCE_MAX_EDGE_PX + 1)],
    ])(
        'should refuse a %s source whose header is too large without decoding it',
        async (_, source) => {
            const { tools } = fakeTools();
            const decode = vi.spyOn(tools, 'decode');
            await expect(processCover(source, tools, { accent: true })).rejects.toMatchObject({
                code: 'COVER_SOURCE_TOO_LARGE',
            });
            expect(decode).not.toHaveBeenCalled();
        },
    );

    it.each([
        ['PNG', pngHeader(SOURCE_MAX_EDGE_PX, SOURCE_MAX_EDGE_PX)],
        ['JPEG', jpegHeader(SOURCE_MAX_EDGE_PX, 1)],
    ])('should decode a %s source whose header is within the limit', async (_, source) => {
        const { tools } = fakeTools();
        const decode = vi.spyOn(tools, 'decode');
        await processCover(source, tools, { accent: true });
        expect(decode).toHaveBeenCalledOnce();
    });

    it('should leave a source with an unreadable header to the decoder', async () => {
        const { tools } = fakeTools({ decodeFails: true });
        const broken = new Blob([new Uint8Array([...PNG_SIGNATURE, 0, 0])]);
        await expect(processCover(broken, tools, { accent: true })).rejects.toMatchObject({
            code: 'COVER_DECODE_FAILED',
        });
    });

    it('should release the decoded image even when rendering fails', async () => {
        const { tools, close } = fakeTools({ renderFails: true });
        await processCover(SOURCE, tools, { accent: true }).catch(() => undefined);
        expect(close).toHaveBeenCalledOnce();
    });
});
