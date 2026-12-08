/*
 * API-063 GET /api/catalog/sources（T-153；Functional Spec CR-021 D188；Technical Spec「CR-021 對技術設計的影響」）：
 * 單一來源總結：引用咗其他碟音檔嘅歌、搵唔到來源嘅歌、有幾個來源嘅歌（用咗邊個）。由同一個 snapshot 計，
 * 同生成 catalog 用同一套規則；唔寫任何嘢。已經過 session 守門（api/routes.ts）
 */
import type { SourceRef, SourceReport } from '@r-gram/catalog';
import type { Context } from 'hono';
import type { AppEnv } from '../app';
import { resolveSnapshot } from './sharedSources';
import { readCatalogSnapshot } from './snapshot';

export interface SourceItem {
    albumId: string;
    albumTitle: string;
    no: number;
    title: string;
}

type Titles = ReadonlyMap<string, string>;

const itemOf = (ref: SourceRef, titles: Titles): SourceItem => ({
    albumId: ref.albumId,
    albumTitle: titles.get(ref.albumId) ?? ref.albumId,
    no: ref.no,
    title: ref.title,
});

const linkOf = (link: { track: SourceRef; from: SourceRef }, titles: Titles) => ({
    track: itemOf(link.track, titles),
    from: itemOf(link.from, titles),
});

const responseOf = (report: SourceReport, titles: Titles) => ({
    linked: report.linked.map((link) => linkOf(link, titles)),
    unresolved: report.unresolved.map((ref) => itemOf(ref, titles)),
    multiple: report.multiple.map((link) => ({
        ...linkOf(link, titles),
        candidates: link.candidates,
    })),
});

export const getSources = async (c: Context<AppEnv>): Promise<Response> => {
    const snapshot = await readCatalogSnapshot(c.env.DB);
    const titles = new Map(snapshot.albums.map((album) => [album.id, album.title]));
    return c.json(responseOf(resolveSnapshot(snapshot).report, titles));
};
