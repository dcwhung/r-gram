/*
 * 開 app 同主頁嘅掣（P3b 流程同截圖共用）：名一律由語言檔（`t()`）同假 catalog 砌，唔寫死畫面文字。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { FAKE_CATALOG, FEATURED_ALBUM, FEATURED_TRACK_NO } from './catalog';
import { installMediaProbe } from './mediaProbe';
import { expect } from './test';

/** Preload（載入 + 旗淡出）完成嘅上限 */
export const PRELOAD_TIMEOUT_MS = 30_000;
export const PRELOAD = '[data-part="preload"]';
export const HOME = '[data-part="home-layer"]';
export const VERSION = '[data-part="version"]';
export const KNOB_HIT = '[data-part="knob-hit"]';

/** 假 catalog 第 `index` 隻碟（主頁一開 = 第 0 隻） */
export const albumAt = (index: number) => {
    const album = FAKE_CATALOG.albums[index];
    if (!album) throw new Error(`Fake catalog has no album #${index}`);
    return album;
};

const firstTrackOf = (index: number) => {
    const track = albumAt(index).tracks[0];
    if (!track) throw new Error(`Album #${index} has no tracks`);
    return track;
};

/** 有 MV 同歌詞嗰首（第一隻碟） */
export const FEATURED_TRACK = FEATURED_ALBUM.tracks.find(
    (track) => track.no === FEATURED_TRACK_NO,
) as (typeof FEATURED_ALBUM.tracks)[number];

type CatalogTrack = ReturnType<typeof firstTrackOf>;

/** 唱片夾（play 嗰陣）嘅名：㩒落會播第 `index` 隻碟嘅 `track`（預設第一首；B-088 ③） */
export const sleeveIdleName = (index = 0, track: CatalogTrack = firstTrackOf(index)) =>
    t('playback.playTrack', { album: albumAt(index).title, no: track.no, title: track.title });

/** 主頁嘅掣（role + 名） */
export const controls = (page: Page) => ({
    sleeveIdle: (index = 0, track?: CatalogTrack) =>
        page.getByRole('button', { name: sleeveIdleName(index, track), exact: true }),
    sleevePlaying: page.getByRole('button', { name: t('playback.pause'), exact: true }),
    discFace: page.getByRole('button', { name: t('list.open'), exact: true }),
    listVeil: page.getByRole('button', { name: t('list.close'), exact: true }),
    dial: page.getByRole('slider', { name: t('disc.change'), exact: true }),
    bookletButton: page.getByRole('button', { name: t('booklet.open'), exact: true }),
    mvButton: page.getByRole('button', { name: t('mv.open'), exact: true }),
    /** 碟名下面嘅歌單欄（純睇，role="list"） */
    column: (index = 0) =>
        page.getByRole('list', { name: t('list.label', { album: albumAt(index).title }) }),
    /** 弧線歌單（role="listbox"） */
    arcList: (index = 0) =>
        page.getByRole('listbox', { name: t('list.label', { album: albumAt(index).title }) }),
});

/**
 * 播緊嘅歌名（左上；Duo 打開・直喺機蓋嘅卡）：SVG text 分行、截短，完整歌名喺 aria-label
 */
export const songTitle = (page: Page, title: string) =>
    page.locator(`[aria-label="${title}"]`).first();

interface BootOptions {
    /** 開頁（裝媒體探針、goto）；false = 頁已經開咗，淨係等 */
    navigate?: boolean;
    /** 等 Preload 完、主頁出；false = 開咗頁就返（截 Preload 嘅相） */
    waitForHome?: boolean;
}

/** 開 app（先裝媒體探針），等 Preload 完、主頁出 */
export const bootApp = async (page: Page, options: BootOptions = {}) => {
    const { navigate = true, waitForHome = true } = options;
    if (navigate) {
        await installMediaProbe(page);
        await page.goto('/');
    }
    if (!waitForHome) return;
    await expect(page.locator(PRELOAD)).toHaveCount(0, { timeout: PRELOAD_TIMEOUT_MS });
    await expect(page.locator(HOME)).toBeAttached();
};
