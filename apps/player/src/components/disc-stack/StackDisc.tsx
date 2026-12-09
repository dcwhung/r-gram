import type { TransitionEvent } from 'react';
import type { DialEntry } from '../../app/dialView';
import { orbitPose, orbitTransform } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { Disc, discHole } from '../disc/Disc';
import { ringPath } from '../disc/ringPath';
import { useDiscLook } from '../disc/useDiscLook';

const TRANSFORM = 'transform';

interface StackDiscProps {
    layout: StageLayout;
    entry: DialEntry;
    /** 離碟疊位置幾遠（擰緊時係小數） */
    offset: number;
    /** 揀中嗰隻（指針最近嗰隻） */
    current: boolean;
    /** 擰緊：直接跟手指，冇過場（W-081） */
    live: boolean;
    /** 即時到位，冇過場（B-110 ①；例如唱片機由細唱片機放大返嚟） */
    instant?: boolean;
    open: boolean;
    spinning: boolean;
    onLanded?: () => void;
}

/** 只計呢隻碟自己嘅位置過場（唔計淡入淡出、白紗同入面嘅元素） */
const landedHandler = (onLanded: (() => void) | undefined) =>
    onLanded &&
    ((event: TransitionEvent<SVGGElement>) => {
        if (event.target === event.currentTarget && event.propertyName === TRANSFORM) onLanded();
    });

/**
 * 唔係正中嘅碟只畫縮圖（唔多載大封面）；判斷失敗就睇縮圖，冇縮圖睇大封面嘅記錄
 *（W-095：一處失敗全部一齊換，D202）
 */
const stackCover = (entry: DialEntry, current: boolean) => ({
    coverUrl: current ? entry.coverUrl : null,
    failureUrls: current ? [entry.thumbUrl, entry.coverUrl] : [entry.thumbUrl ?? entry.coverUrl],
});

/** 碟疊入面嘅位置（沿弧線）、透明度同白紗；收埋緊（absent）嘅碟淡出、唔接受 pointer */
const placement = ({ layout, entry, offset, open, current }: StackDiscProps) => {
    const pose = orbitPose(layout, offset, open);
    const absent = entry.absent ?? false;
    const style = {
        transform: orbitTransform(layout, pose.angle, pose.scale),
        opacity: absent ? 0 : pose.opacity,
    };
    return { absent, style, veil: pose.veil, reachable: current && !absent };
};

/**
 * 一隻碟：位置寫喺 inline transform（沿弧線，orbitTransform；CSS 過場中間每格都喺弧上）；其他碟蓋一層白紗、用縮圖、
 * 唔接受 pointer。收埋緊嘅碟（`absent`，W-078）淡出（opacity 0）、唔接受 pointer、讀屏唔讀
 */
export const StackDisc = (props: StackDiscProps) => {
    const { layout, entry, current, live, instant = false, spinning, onLanded } = props;
    const { disc } = layout;
    const { absent, style, veil, reachable } = placement(props);
    const { coverUrl, failureUrls } = stackCover(entry, current);
    // 白紗嘅碟孔跟碟面而家嘅碟款（單曲封面失敗會由圖案黑膠變黑膠，D196）
    const look = useDiscLook({ ...entry, failureUrls });
    return (
        <g
            data-part="stack-disc"
            data-album={entry.albumId}
            data-current={current}
            data-absent={absent}
            data-live={live}
            data-instant={instant}
            className="stack-disc"
            style={style}
            pointerEvents={reachable ? undefined : 'none'}
            aria-hidden={reachable ? undefined : true}
            onTransitionEnd={current ? landedHandler(onLanded) : undefined}
        >
            <Disc
                r={disc.r}
                layout={layout}
                discStyle={entry.discStyle}
                identity={entry.identity}
                coverUrl={coverUrl}
                failureUrls={failureUrls}
                thumbUrl={entry.thumbUrl}
                accent={entry.accent}
                favourites={entry.face === 'favourites'}
                spinning={current && spinning}
                stillShadow
            />
            <path
                className="stack-veil"
                fillRule="evenodd"
                d={ringPath(disc.r, disc.r * discHole(layout, look.style))}
                fill="#fff"
                style={{ opacity: veil }}
            />
        </g>
    );
};
