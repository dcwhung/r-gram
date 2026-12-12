import type { AlbumLook } from '../../app/miniView';
import type { NowCardLayout } from '../../stage/layouts';
import { markCoverFailed, useCoverFailed } from '../disc/coverFailures';
import { DEF, ref } from '../metal/defIds';
import { BrandSquare, type SquareBox } from '../rotate-notice/BrandSquare';
import { useCoverArt } from '../rotate-notice/useCoverArt';
import { useSvgId } from '../svgId';

interface NowCardCoverProps {
    look: AlbumLook;
    cover: NowCardLayout['cover'];
    box: SquareBox;
}

const square = ({ x, y, size }: SquareBox) => ({ x, y, width: size, height: size });

/** 封面圖鋪滿正方（SVG 版 CoverImg）：失敗記喺共用記錄（D202），所有用同一張圖嘅地方一齊換 */
const CoverImage = ({ href, box }: { href: string; box: SquareBox }) => {
    const failed = useCoverFailed(href);
    if (failed) return null;
    return (
        <image
            href={href}
            crossOrigin="anonymous"
            {...square(box)}
            preserveAspectRatio="xMidYMid slice"
            onError={() => markCoverFailed(href)}
        />
    );
};

/**
 * 機蓋歌資訊卡嘅正方專輯圖（T-167c；Duo 設計稿 nowCard()：圓角、左下落影、斜光澤）。畫咩跟橫向提示頁
 *（`useCoverArt`、`BrandSquare`，CR-025）：有封面顯示封面；冇封面或者載入失敗 = 碟嘅圓標樣式；
 * Favourites（冇圓標資料）= 專輯色塊。純裝飾，歌名喺旁邊
 */
export const NowCardCover = ({ look, cover, box }: NowCardCoverProps) => {
    const { brand, shownUrl } = useCoverArt(look);
    const clipId = useSvgId('now-card-cover');
    const { shadow, corner } = cover;
    return (
        <g data-part="now-card-cover" aria-hidden="true">
            <rect
                data-part="now-card-cover-shadow"
                {...square(box)}
                rx={corner}
                fill="#000"
                opacity={shadow.opacity}
                filter={ref(DEF.shadowLarge)}
                transform={`translate(${shadow.dx} ${shadow.dy})`}
            />
            <clipPath id={clipId}>
                <rect {...square(box)} rx={corner} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
                <rect
                    data-part="now-card-cover-frame"
                    {...square(box)}
                    rx={corner}
                    fill={look.accent}
                />
                {brand ? <BrandSquare brand={brand} box={box} /> : null}
                {!brand && shownUrl !== null ? (
                    <CoverImage key={shownUrl} href={shownUrl} box={box} />
                ) : null}
                <rect data-part="now-card-cover-sheen" {...square(box)} fill={ref(DEF.sheen)} />
            </g>
        </g>
    );
};
