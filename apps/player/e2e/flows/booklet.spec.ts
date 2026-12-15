/*
 * 流程 d（T-040 P3b）：歌書。播有歌詞嗰首 → 㩒 i 掣 → 歌書（role="dialog"）出、歌詞喺度 →
 * Tab 喺舞台入面兜圈（focusTrap.ts：唔會走出舞台；俾暗層蓋住嘅擰碟 `tabindex="-1"`，Tab 唔會去到）→
 * Esc 收、focus 返 i 掣；再開一次，㩒暗位（「關閉歌書」，D25）收。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { bootApp, controls, FEATURED_TRACK } from '../fixtures/app';
import { press, pressOnHit } from '../fixtures/gestures';
import { expect, test } from '../fixtures/test';
import type { E2eDevice } from '../projects';
import { skipUnlessInteractive } from './skips';
import { playFirstTrack } from './steps';

/** 假歌詞第一行（fixtures/network.ts） */
const FIRST_LYRIC = 'E2E 假歌詞第 1 行';
/**
 * 撳幾多下 Tab = 舞台入面 `tabindex="0"` 嘅數目 × LAPS（review S-1013）：focus trap 入面停得嘅位
 * 一定唔多過呢個數，撳兩倍一定兜過一圈
 */
const LAPS = 2;
const TAB_STOPS = '[data-testid="stage"] [tabindex="0"]';

const booklet = (page: Page) =>
    page.getByRole('dialog', { name: t('booklet.label', { title: FEATURED_TRACK.title }) });

const openBooklet = async (page: Page, device: E2eDevice) => {
    await press(device, controls(page).bookletButton);
    await expect(booklet(page)).toBeVisible();
    await expect(booklet(page).getByRole('document', { name: t('booklet.lyrics') })).toContainText(
        FIRST_LYRIC,
    );
};

/** 而家 focus 喺邊：名、喺唔喺舞台入面、係唔係 Tab 停得嘅位 */
const focused = (page: Page) =>
    page.evaluate(() => {
        const active = document.activeElement;
        return {
            label: active?.getAttribute('aria-label') ?? '',
            inStage: Boolean(active?.closest('[data-testid="stage"]')),
            tabStop: active?.getAttribute('tabindex') === '0',
        };
    });

/** 連撳 Tab：每一下都喺舞台入面、停喺 Tab 停得嘅位；回傳去過邊啲名（按次序） */
const tabAround = async (page: Page) => {
    const visited: string[] = [];
    const presses = (await page.locator(TAB_STOPS).count()) * LAPS;
    for (let press = 0; press < presses; press += 1) {
        await page.keyboard.press('Tab');
        const now = await focused(page);
        expect(now, `Tab #${press + 1}`).toMatchObject({ inStage: true, tabStop: true });
        visited.push(now.label);
    }
    return visited;
};

test.describe('flow: booklet', () => {
    test.beforeEach(({ device }) => skipUnlessInteractive(device));

    test('opens with lyrics, traps Tab, closes on Esc and returns focus', async ({
        page,
        device,
    }) => {
        await bootApp(page);
        await playFirstTrack(page, device);
        await openBooklet(page, device);

        const visited = await tabAround(page);
        expect(visited).toContain(t('booklet.close'));
        // 暗層下面嘅擰碟 Tab 唔到（細掣冇俾歌書蓋住，照停得）
        expect(visited).not.toContain(t('disc.change'));
        // 兜圈：第一個位再出現之後，次序同第一圈一樣
        const lap = visited.indexOf(visited[0] ?? '', 1);
        expect(lap).toBeGreaterThan(0);
        visited.forEach((label, index) => expect(label).toBe(visited[index % lap]));

        await page.keyboard.press('Escape');
        await expect(booklet(page)).toHaveCount(0);
        await expect.poll(async () => (await focused(page)).label).toBe(t('booklet.open'));
    });

    test('closes when the dim area is tapped', async ({ page, device }) => {
        await bootApp(page);
        await playFirstTrack(page, device);
        await openBooklet(page, device);
        // 「關閉歌書」係暗層（中間有窿嘅 path）：㩒一點真係落喺暗層嘅位
        const veil = booklet(page).getByRole('button', { name: t('booklet.close') });
        await pressOnHit(page, device, veil);
        await expect(booklet(page)).toHaveCount(0);
        await expect(controls(page).sleevePlaying).toBeVisible();
    });
});
