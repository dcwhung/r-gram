import { CoverImg } from '../disc/CoverImg';
import type { AlbumLook } from '../../app/miniView';
import { BrandSquare } from '../cover-art/BrandSquare';
import { useCoverArt } from '../cover-art/useCoverArt';

export type RotateCoverView = AlbumLook;

/**
 * 正方專輯圖（CR-025）：有封面就顯示封面；冇封面或者載入失敗就跟碟嘅圓標樣式（用戶 2026-12-09；
 * D196–D200）。Favourites 碟嘅歌用真專輯嘅封面資料（`origin`）；真係冇圓標資料先用專輯色塊。純裝飾，名喺旁邊。
 * 揀圖（`useCoverArt`）同正方圓標（`BrandSquare`）同 Duo 打開・直機蓋歌資訊卡共用（T-167c）
 */
export const RotateCover = ({ view }: { view: RotateCoverView }) => {
    const { brand, shownUrl } = useCoverArt(view);
    return (
        <div
            className="rotate-notice__cover"
            data-part="rotate-cover"
            style={{ background: view.accent }}
        >
            {brand ? <BrandSquare brand={brand} /> : null}
            {!brand && shownUrl !== null ? <CoverImg key={shownUrl} href={shownUrl} /> : null}
        </div>
    );
};
