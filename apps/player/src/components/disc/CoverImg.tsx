import { markCoverFailed, useCoverFailed } from './coverFailures';

/**
 * 一張 HTML `<img>` 封面（`DiscCover` 嘅 SVG `<image>` 嘅 HTML 版；審計 A-001）：同碟一樣用 CORS 模式載入
 *（SW cache 同 HTTP cache 用同一份），失敗記喺共用記錄（D202），所有用同一張圖嘅地方一齊換；失敗咗就唔畫，
 * 唔出瀏覽器自己嘅「圖片失敗」圖案（B-076）。純裝飾（alt 空），名喺旁邊
 */
export const CoverImg = ({ href }: { href: string }) => {
    const failed = useCoverFailed(href);
    if (failed) return null;
    return (
        <img
            src={href}
            alt=""
            crossOrigin="anonymous"
            draggable={false}
            onError={() => markCoverFailed(href)}
        />
    );
};
