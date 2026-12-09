import { PHONE_LAYOUT } from '../../stage/layouts';
import { COVER_BRAND_LAYOUT } from '../../stage/layouts/rotateNotice';
import { BrandLabel } from '../disc/BrandLabel';
import { useCoversFailed } from '../disc/coverFailures';
import { CoverImg } from '../disc/CoverImg';
import type { BrandFace } from '../disc/discFace';
import { useBrandFace } from '../disc/useBrandFace';
import type { AlbumLook } from '../../app/miniView';

export type RotateCoverView = AlbumLook;

/** 正方圖嘅半邊（viewBox 單位）：圓標貼住四邊 */
const HALF = 100;
const SIDE = HALF * 2;

/** 正方版圓標：底色鋪滿（圖案黑膠 = 碟色，圓標喺中間），字同碟上面一樣，logo 放正中間 */
const BrandSquare = ({ brand }: { brand: BrandFace }) => (
    <svg viewBox={`${-HALF} ${-HALF} ${SIDE} ${SIDE}`} aria-hidden="true" focusable="false">
        <rect
            x={-HALF}
            y={-HALF}
            width={SIDE}
            height={SIDE}
            fill={brand.disc ?? brand.label.fill}
        />
        <BrandLabel r={HALF * brand.labelScale} face={brand.label} layout={COVER_BRAND_LAYOUT} />
    </svg>
);

/** 要畫嘅圖：大封面；大封面失敗（或者冇）就縮圖（同碟一樣墊住縮圖，D202） */
const useShownUrl = ({ coverUrl, thumbUrl }: RotateCoverView): string | null => {
    const coverFailed = useCoversFailed([coverUrl]);
    return coverUrl !== null && !coverFailed ? coverUrl : (thumbUrl ?? null);
};

/**
 * 正方專輯圖（CR-025）：有封面就顯示封面；冇封面或者載入失敗就跟碟嘅圓標樣式（用戶 2026-12-09；
 * D196–D200）。Favourites 碟嘅歌用真專輯嘅封面資料（`origin`）；真係冇圓標資料先用專輯色塊。純裝飾，名喺旁邊。
 * 碟面同失敗判斷同碟（`Disc`）共用 `useBrandFace`：縮圖同大封面全部失敗先算失敗，一處失敗全部一齊換（D202）
 */
export const RotateCover = ({ view }: { view: RotateCoverView }) => {
    const { brand } = useBrandFace(
        { ...view, failureUrls: [view.thumbUrl ?? null, view.coverUrl] },
        PHONE_LAYOUT,
    );
    const shownUrl = useShownUrl(view);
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
