import type { StageLayout } from '../../stage/layouts';

/**
 * 冇歌詞、攞唔到（T-082；D39 同冇歌嘅歌單一樣做法）：框嘅位置一行提示，冇框（T-134）。
 * 喺碟嘅座標（貼底組）；打開歌書時同歌詞一樣由框沿弧線轉出嚟（booklet-line）
 */
export const LyricsNotice = ({ layout, text }: { layout: StageLayout; text: string }) => {
    const { disc, arc, booklet } = layout;
    return (
        <g data-part="lyrics-notice" className="booklet-line" pointerEvents="none">
            <text
                className="booklet-lyrics-notice"
                x={disc.x - arc.r}
                y={disc.y}
                dominantBaseline="central"
                fontSize={booklet.lyrics.arc.nowMin}
            >
                {text}
            </text>
        </g>
    );
};
