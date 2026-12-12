import { arcFocusPoint } from '../../lyrics/rollPose';
import type { StageLayout } from '../../stage/layouts';

/**
 * 冇歌詞、攞唔到（T-082；D39 同冇歌嘅歌單一樣做法）：弧線中心位（以前框嘅位置）一行提示。
 * 喺碟嘅座標（貼底組）；打開歌書時同歌詞一樣由中心沿弧線轉出嚟（booklet-line）
 */
export const LyricsNotice = ({ layout, text }: { layout: StageLayout; text: string }) => {
    const focus = arcFocusPoint(layout);
    return (
        <g data-part="lyrics-notice" className="booklet-line" pointerEvents="none">
            <text
                className="booklet-lyrics-notice"
                x={focus.x}
                y={focus.y}
                dominantBaseline="central"
                fontSize={layout.booklet.lyrics.arc.nowMin}
            >
                {text}
            </text>
        </g>
    );
};
