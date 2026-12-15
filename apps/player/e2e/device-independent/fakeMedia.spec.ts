/*
 * 假主機嘅音檔（fixtures/network.ts）支援 Range：P3b 嘅播放流程要 seek，Chromium 嘅 `<audio>` 靠 206 先 seek 得。
 * 同裝置無關：喺 `any-device` project 跑一次。
 */
import type { Page } from '@playwright/test';
import { MEDIA_PATH } from '../fixtures/catalog';
import { FAKE_ORIGIN } from '../fixtures/env';
import { AUDIO_BYTES } from '../fixtures/network';
import { expect, test } from '../fixtures/test';

const HTTP_OK = 200;
const HTTP_PARTIAL = 206;
const HTTP_RANGE_NOT_SATISFIABLE = 416;
const AUDIO_URL = `${FAKE_ORIGIN}${MEDIA_PATH}e2e/01.wav`;
/** 頭 12 byte = "RIFF" + 大細 + "WAVE"（驗內容只睇頭 4 byte "RIFF"） */
const HEAD_BYTES = 12;
const SUFFIX_BYTES = 4;
const MAGIC_BYTES = 4;

interface Answer {
    status: number;
    acceptRanges: string | null;
    contentRange: string | null;
    length: number;
    head: string;
}

test.describe('fake media host', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    const fetchAudio = (page: Page, range?: string) =>
        page.evaluate(
            async ({ url, range: header, magic }): Promise<Answer> => {
                const response = await fetch(url, header ? { headers: { Range: header } } : {});
                const bytes = new Uint8Array(await response.arrayBuffer());
                return {
                    status: response.status,
                    acceptRanges: response.headers.get('Accept-Ranges'),
                    contentRange: response.headers.get('Content-Range'),
                    length: bytes.length,
                    head: String.fromCharCode(...bytes.slice(0, magic)),
                };
            },
            { url: AUDIO_URL, range, magic: MAGIC_BYTES },
        );

    test('answers the whole file and advertises byte ranges', async ({ page }) => {
        const answer = await fetchAudio(page);
        expect(answer).toMatchObject({ status: HTTP_OK, acceptRanges: 'bytes', head: 'RIFF' });
        expect(answer.length).toBe(AUDIO_BYTES);
    });

    test('answers a byte range with 206 and Content-Range', async ({ page }) => {
        const answer = await fetchAudio(page, `bytes=0-${HEAD_BYTES - 1}`);
        expect(answer).toMatchObject({
            status: HTTP_PARTIAL,
            acceptRanges: 'bytes',
            contentRange: `bytes 0-${HEAD_BYTES - 1}/${AUDIO_BYTES}`,
            length: HEAD_BYTES,
            head: 'RIFF',
        });
    });

    test('answers an open-ended range from the middle', async ({ page }) => {
        const start = AUDIO_BYTES - SUFFIX_BYTES;
        const answer = await fetchAudio(page, `bytes=${start}-`);
        expect(answer).toMatchObject({
            status: HTTP_PARTIAL,
            contentRange: `bytes ${start}-${AUDIO_BYTES - 1}/${AUDIO_BYTES}`,
            length: SUFFIX_BYTES,
        });
    });

    test('rejects a range past the end with 416', async ({ page }) => {
        const answer = await fetchAudio(page, `bytes=${AUDIO_BYTES}-`);
        expect(answer.status).toBe(HTTP_RANGE_NOT_SATISFIABLE);
        expect(answer.contentRange).toBe(`bytes */${AUDIO_BYTES}`);
    });
});
