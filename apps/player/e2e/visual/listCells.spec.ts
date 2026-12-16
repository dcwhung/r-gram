/*
 * 截圖基準：第 18–20 版嘅歌單同字母盤格（淨係高身手機，shoot.ts）。
 *   長歌單（30 首）：弧線歌單框入面係第一首、㩒 End 之後係最後一首（頭尾相接嘅接駁位喺下面）。
 *   歌少嘅碟（3 首）：主頁（歌單欄）同弧線歌單。
 *   指住 ♥／指住第一隻碟：本機有收藏（`rgram.favourites.v1`）先有 ♥ 格（排最尾），刻度重新分佈。
 * 用 seed 本身嘅碟（30 首、3 首），唔使加假碟：字母盤同其他基準一樣。
 */
import type { Page } from '@playwright/test';
import { FAVOURITES_STORAGE_KEY } from '../../src/config/storageKeys';
import { t } from '../../src/i18n/t';
import { albumAt, bootApp, controls } from '../fixtures/app';
import { FAKE_CATALOG } from '../fixtures/catalog';
import { closeDial, turnDialTo } from '../fixtures/dial';
import { pressOnHit } from '../fixtures/gestures';
import { expect, test } from '../fixtures/test';
import type { E2eDevice } from '../projects';
import {
    hideTvVolatileParts,
    shootSettled,
    skipUnlessExtraCellsDevice,
    VISUAL_RETRIES,
} from './shoot';

const LONG_LIST_TRACKS = 30;
const FEW_TRACKS = 3;

/** 假 catalog 入面第一隻有 `count` 首歌嘅碟 */
const discWithTracks = (count: number) => {
    const index = FAKE_CATALOG.albums.findIndex((album) => album.tracks.length === count);
    if (index < 0) throw new Error(`Fake catalog has no disc with ${count} tracks`);
    return index;
};

const LONG_LIST_DISC = discWithTracks(LONG_LIST_TRACKS);
const FEW_TRACKS_DISC = discWithTracks(FEW_TRACKS);
/** ♥ 格排喺全部真碟後面 */
const HEART_POSITION = FAKE_CATALOG.albums.length;

/** 收藏幾首（第一隻碟第一首、第三隻碟第二首），收藏時間跟次序 */
const FAVOURITES = [albumAt(0).tracks[0], albumAt(2).tracks[1]].map((track, index) => ({
    trackId: track?.id ?? '',
    addedAt: index + 1,
}));

/** 擰去第 `index` 隻碟、收字母盤（冇歌播緊：主頁變做嗰隻碟） */
const showDisc = async (page: Page, device: E2eDevice, index: number) => {
    const ui = controls(page);
    await turnDialTo(page, ui.dial, index);
    await expect(ui.dial).toHaveAttribute('aria-valuenow', String(index));
    await closeDial(page, device);
    await expect(ui.sleeveIdle(index)).toBeEnabled();
};

const openArcList = async (page: Page, device: E2eDevice, index: number) => {
    const ui = controls(page);
    await pressOnHit(page, device, ui.discFace);
    await expect(ui.arcList(index)).toBeFocused();
};

const selectedRow = (page: Page, index: number, track: { no: number; title: string }) =>
    controls(page)
        .arcList(index)
        .getByRole('option', { name: t('list.track', { no: track.no, title: track.title }) });

test.describe.configure({ retries: VISUAL_RETRIES });
test.beforeEach(({ page }) => hideTvVolatileParts(page));

test.describe('screenshot baselines: lists and dial', () => {
    test.beforeEach(({ device }) => skipUnlessExtraCellsDevice(device));

    test('a 30-track list with the first and the last row in frame', async ({ page, device }) => {
        await bootApp(page);
        await showDisc(page, device, LONG_LIST_DISC);
        await openArcList(page, device, LONG_LIST_DISC);
        const { tracks } = albumAt(LONG_LIST_DISC);
        const [first] = tracks;
        const last = tracks.at(-1);
        if (!first || !last) throw new Error('Long list disc has no tracks');
        await expect(selectedRow(page, LONG_LIST_DISC, first)).toHaveAttribute(
            'aria-selected',
            'true',
        );
        await shootSettled(page, 'list-30-first');
        await page.keyboard.press('End');
        await expect(selectedRow(page, LONG_LIST_DISC, last)).toHaveAttribute(
            'aria-selected',
            'true',
        );
        await shootSettled(page, 'list-30-last');
    });

    test('a disc with few tracks', async ({ page, device }) => {
        await bootApp(page);
        await showDisc(page, device, FEW_TRACKS_DISC);
        await expect(controls(page).column(FEW_TRACKS_DISC)).toBeVisible();
        await shootSettled(page, 'few-tracks-home');
        await openArcList(page, device, FEW_TRACKS_DISC);
        await shootSettled(page, 'few-tracks-list');
    });

    test('the pointer on ♥ and on the first disc', async ({ page }) => {
        await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
            FAVOURITES_STORAGE_KEY,
            JSON.stringify(FAVOURITES),
        ] as const);
        await bootApp(page);
        const { dial } = controls(page);
        await expect(dial).toHaveAttribute('aria-valuemax', String(HEART_POSITION));
        await turnDialTo(page, dial, HEART_POSITION);
        await expect(dial).toHaveAttribute('aria-valuenow', String(HEART_POSITION));
        await shootSettled(page, 'dial-heart');
        await turnDialTo(page, dial, 0);
        await expect(dial).toHaveAttribute('aria-valuenow', '0');
        await shootSettled(page, 'dial-first-with-heart');
    });
});
