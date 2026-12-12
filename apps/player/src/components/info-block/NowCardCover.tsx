import type { AlbumLook } from '../../app/miniView';
import type { NowCardLayout } from '../../stage/layouts';
import { DEF, ref } from '../metal/defIds';
import { BrandSquare } from '../cover-art/BrandSquare';
import { CoverImage } from '../cover-art/CoverImage';
import { type SquareBox, squareAttributes as square } from '../cover-art/squareBox';
import { useCoverArt } from '../cover-art/useCoverArt';
import { useSvgId } from '../svgId';

interface NowCardCoverProps {
    look: AlbumLook;
    cover: NowCardLayout['cover'];
    box: SquareBox;
}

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
