import { COVER_BRAND_LAYOUT } from '../../stage/layouts/rotateNotice';
import { BrandLabel } from '../disc/BrandLabel';
import type { BrandFace } from '../disc/discFace';

/** 正方圖嘅半邊（viewBox 單位）：圓標貼住四邊 */
const HALF = 100;
const SIDE = HALF * 2;

/** 畫喺 SVG 入面時嘅位置同大細（設計單位）；HTML 入面冇畀，由 CSS 定大細 */
export interface SquareBox {
    x: number;
    y: number;
    size: number;
}

interface BrandSquareProps {
    brand: BrandFace;
    box?: SquareBox;
}

const boxAttributes = (box?: SquareBox) =>
    box ? { x: box.x, y: box.y, width: box.size, height: box.size } : {};

/**
 * 正方版圓標（橫向提示頁 CR-025；T-167c 抽出嚟同 Duo 打開・直機蓋歌資訊卡共用）：底色鋪滿（圖案黑膠 = 碟色，
 * 圓標喺中間），字同碟上面一樣，logo 放正中間
 */
export const BrandSquare = ({ brand, box }: BrandSquareProps) => (
    <svg
        viewBox={`${-HALF} ${-HALF} ${SIDE} ${SIDE}`}
        aria-hidden="true"
        focusable="false"
        {...boxAttributes(box)}
    >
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
