/*
 * robots.txt 同 manifest（backlog B-023；T-040 P3a）：內容同裝置無關，喺 `any-device` project 跑一次（review S-1005）。
 * 畫面文字由語言檔嚟（`t()`），唔寫死。
 */
import { t } from '../../src/i18n/t';
import { expect, test } from '../fixtures/test';

const HTTP_OK = 200;

test('serves robots.txt and a parsable manifest', async ({ page, request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(HTTP_OK);
    expect(await robots.text()).toMatch(/^User-agent:/im);

    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(href).toBeTruthy();
    const manifest = await request.get(href ?? '');
    expect(manifest.status()).toBe(HTTP_OK);
    const parsed = (await manifest.json()) as { name?: string; description?: string };
    expect(parsed.name).toBe(t('app.name'));
    expect(parsed.description).toBe(t('app.description'));
});
