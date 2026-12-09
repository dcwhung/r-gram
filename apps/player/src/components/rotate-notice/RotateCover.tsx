import { useState } from 'react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { BrandLabel } from '../disc/BrandLabel';
import { type BrandFace, brandFaceFor, discLookOf } from '../disc/discFace';
import type { RotateView } from './rotateView';

export type RotateCoverView = Pick<
    RotateView,
    'coverUrl' | 'thumbUrl' | 'accent' | 'discStyle' | 'identity'
>;

/** 正方圖嘅半邊（viewBox 單位）：圓標貼住四邊 */
const HALF = 100;
const SIDE = HALF * 2;

/** 冇封面／失敗嘅碟面，同碟上面嘅圓標一樣；Favourites 碟或者有封面 = null */
const brandOf = (view: RotateCoverView, failed: boolean): BrandFace | null =>
    brandFaceFor({
        look: discLookOf(view.identity, view.discStyle, failed),
        identity: view.identity,
        accent: view.accent,
        brand: PHONE_LAYOUT.brandLabel,
        discStyles: PHONE_LAYOUT.discStyles,
    });

/** 正方版圓標：底色鋪滿（圖案黑膠 = 碟色，圓標喺中間），logo 同字同碟上面一樣 */
const BrandSquare = ({ brand }: { brand: BrandFace }) => (
    <svg viewBox={`${-HALF} ${-HALF} ${SIDE} ${SIDE}`} aria-hidden="true" focusable="false">
        <rect
            x={-HALF}
            y={-HALF}
            width={SIDE}
            height={SIDE}
            fill={brand.disc ?? brand.label.fill}
        />
        <BrandLabel
            r={HALF * brand.labelScale}
            face={brand.label}
            layout={PHONE_LAYOUT.brandLabel}
        />
    </svg>
);

/**
 * 正方專輯圖（CR-025）：有封面就顯示封面；冇封面或者載入失敗就跟碟嘅圓標樣式（用戶 2026-12-09；
 * D196–D200）；Favourites 碟冇圓標，用專輯色塊。純裝飾，名喺旁邊
 */
export const RotateCover = ({ view }: { view: RotateCoverView }) => {
    const url = view.coverUrl ?? view.thumbUrl;
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const failed = url !== null && url === failedUrl;
    const brand = url === null || failed ? brandOf(view, failed) : null;
    return (
        <div
            className="rotate-notice__cover"
            data-part="rotate-cover"
            style={{ background: view.accent }}
        >
            {url !== null && !failed ? (
                <img src={url} alt="" draggable={false} onError={() => setFailedUrl(url)} />
            ) : null}
            {brand ? <BrandSquare brand={brand} /> : null}
        </div>
    );
};
