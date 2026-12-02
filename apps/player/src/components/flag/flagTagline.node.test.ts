// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { TAGLINE_FONT, TAGLINE_GREY } from './taglineStyle';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)));

const TOKENS = read('../../styles/tokens.css').toString('utf8');
const token = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(TOKENS)?.[1]?.trim();

const RGBA = 4;
/** 「不透明」= alpha 過半（字邊嘅反鋸齒像素算一半） */
const OPAQUE_FROM = 128;

interface Pixels {
    width: number;
    height: number;
    alphaAt: (x: number, y: number) => number;
}

/** PNG 一行嘅 filter（type 0–4）還原 */
const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c;
    const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
    if (pa <= pb && pa <= pc) return a;
    return pb <= pc ? b : c;
};

const unfilter = (type: number, row: Buffer, above: Buffer) =>
    row.forEach((byte, i) => {
        const left = i >= RGBA ? (row[i - RGBA] ?? 0) : 0;
        const up = above[i] ?? 0;
        const corner = i >= RGBA ? (above[i - RGBA] ?? 0) : 0;
        const predictors = [0, left, up, (left + up) >> 1, paeth(left, up, corner)];
        row[i] = (byte + (predictors[type] ?? 0)) & 0xff;
    });

/** 解 8-bit RGBA、冇 interlace 嘅 PNG（logo-full.png 就係），只要 alpha */
const decodePng = (file: Buffer): Pixels => {
    const width = file.readUInt32BE(16);
    const height = file.readUInt32BE(20);
    expect([file[24], file[25], file[28]]).toEqual([8, 6, 0]);
    const idat: Buffer[] = [];
    for (let at = 8; at < file.length;) {
        const length = file.readUInt32BE(at);
        if (file.toString('latin1', at + 4, at + 8) === 'IDAT') {
            idat.push(file.subarray(at + 8, at + 8 + length));
        }
        at += length + 12;
    }
    const raw = inflateSync(Buffer.concat(idat));
    const stride = width * RGBA;
    const rows: Buffer[] = [];
    for (let y = 0; y < height; y += 1) {
        const row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
        unfilter(raw[y * (stride + 1)] ?? 0, row, rows[y - 1] ?? Buffer.alloc(stride));
        rows.push(row);
    }
    return { width, height, alphaAt: (x, y) => rows[y]?.[x * RGBA + 3] ?? 0 };
};

/** 最底一段有不透明像素嘅行（= 英文字樣），入面最左同最右嘅列 */
const wordmarkColumns = ({ width, height, alphaAt }: Pixels) => {
    const xs = (y: number) =>
        Array.from({ length: width }, (_, x) => x).filter((x) => alphaAt(x, y) >= OPAQUE_FROM);
    let y = height - 1;
    while (y >= 0 && xs(y).length === 0) y -= 1;
    const columns: number[] = [];
    while (y >= 0 && xs(y).length > 0) {
        columns.push(...xs(y));
        y -= 1;
    }
    return { from: Math.min(...columns), to: Math.max(...columns) };
};

/* T-122：字樣嘅位置由 PNG 量一次寫入版面表（設計稿 LOGO_WORDMARK）；換 logo 圖呢度會 fail，提你再量 */
describe('Preload tagline data', () => {
    it('should match the RubberBand wordmark measured from logo-full.png', () => {
        const pixels = decodePng(read('../../assets/logo-full.png'));
        const { from, to } = wordmarkColumns(pixels);
        const { wordmark } = PHONE_LAYOUT.preload.tagline;
        expect(from).toBeCloseTo(wordmark.from * pixels.width, 6);
        expect(to).toBeCloseTo(wordmark.to * pixels.width, 6);
    });

    // canvas 讀唔到 CSS 變數：taglineStyle 嘅常數要同 tokens.css 一樣
    it('should use the tagline grey and the CJK stack of tokens.css', () => {
        expect(token('--color-flag-tagline')).toBe(TAGLINE_GREY);
        expect(token('--font-cjk')).toBe(TAGLINE_FONT);
    });
});
