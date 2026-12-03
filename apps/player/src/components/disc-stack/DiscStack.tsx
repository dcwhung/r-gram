import { Fragment, type ReactNode, type TransitionEvent } from 'react';
import type { DialEntry } from '../../app/dialView';
import { orbitPose, orbitTransform } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { Disc, discHole } from '../disc/Disc';
import { ringPath } from '../disc/ringPath';
import './discStack.css';
import { type LiveTurn, useLiveTurn } from './liveTurn';
import { stackSlots } from './stackOrder';
import { useSnapNotice } from './useSnapNotice';
import { useFadingOut } from './useFadingOut';

interface DiscStackProps {
    layout: StageLayout;
    entries: readonly DialEntry[];
    current: number;
    /** 字母盤打開：其他碟沿弧線滑入 */
    open: boolean;
    /** 揀中嗰隻碟轉緊 */
    spinning: boolean;
    /** 緊接喺揀中嗰隻碟後面畫嘅嘢（唱片壓碟：喺佢上面，但之後嘅碟滑入時蓋過佢） */
    children?: ReactNode;
    /** 揀中嗰隻碟嘅位置過場完咗（停定喺轉盤；T-119、S-299） */
    onLanded?: () => void;
    /** 擰緊旋鈕時碟疊嘅小數位置（第 22 版補三：連續跟手指）；冇 = 跟揀中嗰隻 */
    liveTurn?: LiveTurn;
    /** 擰緊之後鬆手、碟疊開始沿弧線吸附（W-081；壓碟層等停定） */
    onSnap?: () => void;
}

/**
 * slot 嘅 key 前綴：專輯 id 唔會有 `#`，唔會撞。key 跟住而家隻碟變（W-037）：轉一格時 React 重新 mount slot，
 * 而唔係搬碟。固定 key 嘅話，向後轉時 React 會將啱啱離開轉盤嗰隻碟喺 DOM 拎走再插返，佢嘅 CSS 過場就冇咗（跳位）
 */
const SLOT_KEY = '#slot';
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
 * 一隻碟：位置寫喺 inline transform（沿弧線，orbitTransform；CSS 過場中間每格都喺弧上）；其他碟蓋一層白紗、用縮圖、
 * 唔接受 pointer。收埋緊嘅碟（`absent`，W-078）淡出（opacity 0）、唔接受 pointer、讀屏唔讀
 */
const StackDisc = (props: StackDiscProps) => {
    const { layout, entry, offset, current, live, open, spinning, onLanded } = props;
    const { disc } = layout;
    const pose = orbitPose(layout, offset, open);
    const absent = entry.absent ?? false;
    const style = {
        transform: orbitTransform(layout, pose.angle, pose.scale),
        opacity: absent ? 0 : pose.opacity,
    };
    const reachable = current && !absent;
    return (
        <g
            data-part="stack-disc"
            data-album={entry.albumId}
            data-current={current}
            data-absent={absent}
            data-live={live}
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
                coverUrl={current ? entry.coverUrl : null}
                thumbUrl={entry.thumbUrl}
                accent={entry.accent}
                favourites={entry.face === 'favourites'}
                spinning={current && spinning}
            />
            <path
                className="stack-veil"
                fillRule="evenodd"
                d={ringPath(disc.r, disc.r * discHole(layout, entry.discStyle))}
                fill="#fff"
                style={{ opacity: pose.veil }}
            />
        </g>
    );
};

/**
 * 轉盤上面嘅碟（設計稿 discs()、discPose()）：揀中嗰隻留喺轉盤；轉碟時其他碟沿弧線滑入，疊喺上面，
 * 右邊嗰張永遠最頂。第 21 版（D131）唔再頭尾相接（stackOrder）：按刻度次序由底畫到頂，♥ 後面、第一隻碟前面冇碟。
 * 每隻碟以專輯 id 做 key：轉碟時同一隻碟由弧線滑去轉盤（唔會重新 mount），唔喺範圍入面嘅碟唔畫；
 * 換碟時新嚟嘅封面由 0° 開始（B-033）。
 */
export const DiscStack = ({
    layout,
    entries,
    current,
    open,
    spinning,
    children,
    onLanded,
    liveTurn,
    onSnap,
}: DiscStackProps) => {
    const fading = useFadingOut(entries);
    const live = useLiveTurn(liveTurn);
    useSnapNotice(live, onSnap);
    const position = live ?? current;
    // 一列有 key 嘅兄弟：換碟時碟唔會重新 mount、唔會搬；slot（唱片夾）跟住而家隻碟重新 mount，佢喺轉盤中心，睇唔到
    return stackSlots(entries.length, position, layout.orbit).flatMap(({ index, offset }) => {
        const entry = entries[index];
        // 收埋咗嘅碟（W-078）只喺淡出期間畫
        if (!entry || (entry.absent && !fading.has(entry.albumId))) return [];
        const disc = (
            <StackDisc
                key={entry.albumId}
                layout={layout}
                entry={entry}
                offset={offset}
                current={index === current}
                live={live !== null}
                open={open}
                spinning={spinning}
                onLanded={onLanded}
            />
        );
        return index === current
            ? [disc, <Fragment key={`${SLOT_KEY}-${entry.albumId}`}>{children}</Fragment>]
            : [disc];
    });
};
