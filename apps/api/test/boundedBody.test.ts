/*
 * 有上限嘅 JSON body（lib/http.ts，backlog B-047 ①）：`Content-Length` 已經講明一定超過上限 → 唔讀 body 就擋；
 * 冇 `Content-Length`，或者佢未必超過（字元數 ≤ byte 數 ≤ 3 × 字元數 + BOM）→ 照讀完再按字元數判斷
 */
import type { Context } from 'hono';
import { BODY_TOO_LARGE, readBoundedJsonObject } from '../src/lib/http';

const MAX_CHARS = 100;
/** UTF-8 一個 UTF-16 單位最多 3 byte；開頭嘅 BOM 解碼時去走，佔 3 byte */
const UTF8_MAX_BYTES_PER_UNIT = 3;
const BOM_BYTES = 3;
const SURELY_TOO_LARGE = MAX_CHARS * UTF8_MAX_BYTES_PER_UNIT + BOM_BYTES + 1;

/** 淨係有 `req.header` 同 `req.text` 嘅 Context；`text` 叫過幾多次記低 */
const contextWith = (body: string, contentLength?: number) => {
    const reads = { count: 0 };
    const req = {
        header: (name: string) =>
            name.toLowerCase() === 'content-length' && contentLength !== undefined
                ? String(contentLength)
                : undefined,
        text: async () => {
            reads.count += 1;
            return body;
        },
    };
    return { c: { req } as unknown as Context, reads };
};

describe('readBoundedJsonObject', () => {
    it('should refuse a body whose Content-Length is surely too large without reading it', async () => {
        const { c, reads } = contextWith('{}', SURELY_TOO_LARGE);
        expect(await readBoundedJsonObject(c, MAX_CHARS)).toBe(BODY_TOO_LARGE);
        expect(reads.count).toBe(0);
    });

    it('should still read a body whose Content-Length may fit once decoded', async () => {
        const text = `{"a":"${'字'.repeat(MAX_CHARS - '{"a":""}'.length)}"}`;
        const { c, reads } = contextWith(text, SURELY_TOO_LARGE - 1);
        expect(await readBoundedJsonObject(c, MAX_CHARS)).toEqual({ a: expect.any(String) });
        expect(reads.count).toBe(1);
    });

    it('should count characters after reading without a Content-Length', async () => {
        const exact = `{"a":"${'x'.repeat(MAX_CHARS - '{"a":""}'.length)}"}`;
        expect(exact).toHaveLength(MAX_CHARS);
        expect(await readBoundedJsonObject(contextWith(exact).c, MAX_CHARS)).toEqual({
            a: expect.any(String),
        });
        const over = contextWith(`${exact} `).c;
        expect(await readBoundedJsonObject(over, MAX_CHARS)).toBe(BODY_TOO_LARGE);
    });

    it('should ignore a Content-Length that is not a number', async () => {
        const { c, reads } = contextWith('{"a":1}');
        (c.req as unknown as { header: () => string }).header = () => 'lots';
        expect(await readBoundedJsonObject(c, MAX_CHARS)).toEqual({ a: 1 });
        expect(reads.count).toBe(1);
    });
});
