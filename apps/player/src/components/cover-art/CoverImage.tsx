import { markCoverFailed, useCoverFailed } from '../disc/coverFailures';
import { type SquareBox, squareAttributes } from './squareBox';

/**
 * 封面圖鋪滿正方（S-931：碟面封面同機蓋歌資訊卡共用）：失敗記喺共用記錄（D202），所有用同一張圖嘅地方一齊換；
 * 失敗咗就唔畫（下面嘅底色或者圓標頂上）
 */
export const CoverImage = ({ href, box }: { href: string; box: SquareBox }) => {
    const failed = useCoverFailed(href);
    if (failed) return null;
    return (
        <image
            href={href}
            crossOrigin="anonymous"
            {...squareAttributes(box)}
            preserveAspectRatio="xMidYMid slice"
            onError={() => markCoverFailed(href)}
        />
    );
};
