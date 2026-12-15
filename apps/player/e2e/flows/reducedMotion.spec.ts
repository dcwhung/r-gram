/*
 * 流程 g（T-040 P3b；Technical Spec「E2E 截圖（T-040）」：減少動態效果再行一次）：
 * `reducedMotion: 'reduce'` 再行一組代表性嘅流程（弧線歌單開收、播歌、擰碟拎住另一隻碟、歌書、MV），
 * 每個過場之後即刻驗：冇有限長度嘅 CSS／Web 動畫行緊（過場行即時路徑：`durationFor()` = 0、
 * CSS 只喺 `prefers-reduced-motion: no-preference` 先有動畫），狀態已經到位。
 * 不停重覆嘅效果（唱片轉、音量條）唔計：佢哋唔係過場。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { bootApp, controls, FEATURED_TRACK } from '../fixtures/app';
import { closeDial, turnDialTo } from '../fixtures/dial';
import { press, pressOnHit } from '../fixtures/gestures';
import { expect, test } from '../fixtures/test';
import { skipUnlessInteractive } from './skips';
import { playFirstTrack } from './steps';

/** 有限長度、行緊嘅動畫（CSS animation／transition、Web Animations）：名同長度 */
const runningTransitions = (page: Page) =>
    page.evaluate(() =>
        document
            .getAnimations()
            .filter((animation) => {
                const timing = animation.effect?.getComputedTiming();
                const finite = Number.isFinite(timing?.iterations ?? Infinity);
                return animation.playState === 'running' && finite && Number(timing?.duration) > 0;
            })
            .map((animation) => {
                const named = animation as Animation & {
                    animationName?: string;
                    transitionProperty?: string;
                };
                return named.animationName ?? named.transitionProperty ?? animation.id;
            }),
    );

const expectInstant = async (page: Page, step: string) =>
    expect(await runningTransitions(page), step).toEqual([]);

test.describe('flow: reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test.beforeEach(({ device }) => skipUnlessInteractive(device));

    test('arc list, play, dial, booklet and MV take the instant path', async ({ page, device }) => {
        await bootApp(page);
        const ui = controls(page);
        await expectInstant(page, 'home');

        await pressOnHit(page, device, ui.discFace);
        await expect(ui.arcList()).toBeVisible();
        await expectInstant(page, 'arc list opened');
        await pressOnHit(page, device, ui.listVeil);
        await expect(ui.arcList()).toHaveCount(0);
        await expectInstant(page, 'arc list closed');

        await playFirstTrack(page, device);
        await expectInstant(page, 'playing');

        await turnDialTo(page, ui.dial, 1);
        await expectInstant(page, 'dial released');
        await closeDial(page, device);
        await expect(ui.column(1)).toBeVisible();
        await expectInstant(page, 'holding another disc');
        const back = t('miniTurntable.backPlaying', { title: FEATURED_TRACK.title });
        await press(device, page.getByRole('button', { name: back }));
        await expect(ui.sleevePlaying).toBeVisible();
        await expectInstant(page, 'back to the playing disc');

        await press(device, ui.bookletButton);
        await expect(page.getByRole('dialog')).toBeVisible();
        await expectInstant(page, 'booklet opened');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expectInstant(page, 'booklet closed');

        await press(device, ui.mvButton);
        const tv = page.getByRole('group', { name: t('mv.tv') });
        await expect(tv).toBeVisible();
        await expectInstant(page, 'TV risen');
        await press(device, tv.getByRole('button', { name: t('mv.stop') }));
        await expect(tv).toHaveCount(0);
        await expectInstant(page, 'TV gone');
    });
});
