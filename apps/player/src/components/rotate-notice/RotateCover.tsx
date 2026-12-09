import { useState } from 'react';
import type { RotateView } from './rotateView';

/** 正方專輯圖（CR-025）：封面載入唔到（或者冇封面，例如 Favourites 碟）就用專輯色塊；純裝飾，名喺旁邊 */
export const RotateCover = ({
    view,
}: {
    view: Pick<RotateView, 'coverUrl' | 'thumbUrl' | 'accent'>;
}) => {
    const url = view.coverUrl ?? view.thumbUrl;
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const usable = url !== null && url !== failedUrl;
    return (
        <div
            className="rotate-notice__cover"
            data-part="rotate-cover"
            style={{ background: view.accent }}
        >
            {usable ? (
                <img src={url} alt="" draggable={false} onError={() => setFailedUrl(url)} />
            ) : null}
        </div>
    );
};
