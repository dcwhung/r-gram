/*
 * 專輯相關回應（Technical Spec API-010、API-012、API-017、API-050；以 apps/api 嘅實際回應為準，CR-008）
 */
import type { CoverKind } from '../scan/classifyFile';
import type { ReleaseCategory } from '../schema/releaseCategory';
import type { CheckItem } from './checkItem';

/** API-010 同 API-012 共用嘅專輯欄（唔包檢查結果） */
export interface ApiAlbum {
    id: string;
    title: string;
    wheelKey: string;
    year: number | null;
    category: ReleaseCategory;
    categoryNo: number;
    accent: string;
    cover: string | null;
    coverSourceEtag: string | null;
    thumb: string | null;
    cover2: string | null;
    thumb2: string | null;
    cover2SourceEtag: string | null;
    folder: string;
    hasInfo: boolean;
    updatedAt: string;
}

/** API-010 嘅全站統計（D35、D80） */
export interface SiteStats {
    albums: number;
    tracks: number;
    tracksWithAudio: number;
    tracksWithLyrics: number;
    tracksWithMv: number;
    albumsWithCover: number;
}

/** API-050 PUT /api/assets 嘅回應 */
export interface UploadedImage {
    name: string;
}

/**
 * API-017 PUT /api/albums/:id/cover 嘅 request body（管理端送）。accent（#rrggbb）只可以喺第一張（D69）；
 * 冇 = 專輯色唔郁（送 null 係 INVALID_VALUE）。Worker 讀入後變 `accent: string | null`（`CoverBody`）
 */
export interface CoverRequestBody {
    slot: CoverKind;
    cover: string;
    thumb: string;
    sourceKey: string;
    sourceEtag: string;
    accent?: string;
    notSquare: boolean;
}

/** API-017 嘅回應：寫入後嘅專輯同佢全部檢查結果（B-092 ⑦：管理端要讀返 `checks`） */
export interface CoverResponse {
    album: ApiAlbum;
    checks: CheckItem[];
}
