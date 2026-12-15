/*
 * 個別 spec 換走假 catalog（page.route 行先過 context 嗰個）：淨係改歌名呢類資料，碟嘅數目、次序、id 唔郁，
 * 所以字母盤、封面、音檔路徑同預設嗰份一樣，其他截圖基準唔受影響。改完照用播放端嘅 validator 驗一次。
 */
import type { Page } from '@playwright/test';
import { type CatalogDocument, parseCatalogDocument } from '@r-gram/catalog';
import { FAKE_CATALOG } from './catalog';
import { CATALOG_URL } from './env';
import { fulfilJson } from './network';

/** 第 `albumIndex` 隻碟第 `no` 首換歌名（設計稿長歌名格嘅示範歌名） */
export const withTrackTitle = (albumIndex: number, no: number, title: string): CatalogDocument => ({
    ...FAKE_CATALOG,
    albums: FAKE_CATALOG.albums.map((album, index) =>
        index === albumIndex
            ? {
                  ...album,
                  tracks: album.tracks.map((track) =>
                      track.no === no ? { ...track, title } : track,
                  ),
              }
            : album,
    ),
});

/** 開 app 之前叫：之後 catalog 一律答 `document`（驗唔過即刻 throw） */
export const serveCatalog = async (page: Page, document: CatalogDocument) => {
    const parsed = parseCatalogDocument(document);
    if (!parsed.ok) {
        throw new Error(`Catalog override is invalid: ${JSON.stringify(parsed.errors[0])}`);
    }
    const body = JSON.stringify(parsed.document);
    await page.route(CATALOG_URL.href, (route) => fulfilJson(route, body));
};
