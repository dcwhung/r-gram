import type { AlbumLook } from '../../app/miniView';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { useCoversFailed } from '../disc/coverFailures';
import type { BrandFace } from '../disc/discFace';
import { useBrandFace } from '../disc/useBrandFace';

export interface CoverArt {
    /** 冇封面或者全部載入失敗：碟嘅圓標樣式；Favourites（冇圓標資料）= null */
    brand: BrandFace | null;
    /** 要畫嘅圖：大封面；大封面失敗（或者冇）就縮圖；都冇 = null */
    shownUrl: string | null;
}

/** 大封面；大封面失敗（或者冇）就縮圖（同碟一樣墊住縮圖，D202） */
const useShownUrl = ({ coverUrl, thumbUrl }: AlbumLook): string | null => {
    const coverFailed = useCoversFailed([coverUrl]);
    return coverUrl !== null && !coverFailed ? coverUrl : (thumbUrl ?? null);
};

/**
 * 正方專輯圖畫咩（CR-025、D196–D202；T-167c 由 RotateCover 抽出嚟，Duo 打開・直機蓋歌資訊卡共用）：
 * 碟面同失敗判斷同碟（`Disc`）共用 `useBrandFace`：縮圖同大封面全部失敗先算失敗，一處失敗全部一齊換
 */
export const useCoverArt = (look: AlbumLook): CoverArt => {
    const { brand } = useBrandFace(
        { ...look, failureUrls: [look.thumbUrl ?? null, look.coverUrl] },
        PHONE_LAYOUT,
    );
    return { brand, shownUrl: useShownUrl(look) };
};
