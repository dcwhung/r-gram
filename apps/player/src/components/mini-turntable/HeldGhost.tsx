import type { CSSProperties } from 'react';
import type { DialEntry } from '../../app/dialView';
import { orbitTransform } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { Disc } from '../disc/Disc';
import './machineSwap.css';

/** 手上隻碟滑去碟疊邊一格（設計稿 heldGhost()：字母盤打開時前兩隻碟嘅位，左上） */
const STACK_PLACE = -2;

interface HeldGhostProps {
    layout: StageLayout;
    /** 手上嗰隻碟 */
    entry: DialEntry;
}

/**
 * 手上隻碟嘅替身（T-127；D142；設計稿第 22 版補一 heldGhost()）：㩒細唱片機返去時，由轉盤位置滑去碟疊兼淡走；
 * 唱片機替身喺佢上面放大返正中。動畫喺 machineSwap.css；inline style = 終點（淡走咗）。只係畫面
 */
export const HeldGhost = ({ layout, entry }: HeldGhostProps) => {
    const { disc, orbit } = layout;
    // 第 22 版補三：沿弧線滑走（同碟疊一樣嘅 orbitTransform，keyframes 逐個 function 插值）
    const to = orbitTransform(layout, orbit.startDeg + STACK_PLACE * orbit.stepDeg, orbit.scale);
    const style = {
        '--held-from': orbitTransform(layout, orbit.startDeg, 1),
        '--held-to': to,
        transform: to,
        opacity: 0,
    } as CSSProperties;
    return (
        <g
            data-part="held-ghost"
            data-album={entry.albumId}
            className="held-ghost"
            style={style}
            aria-hidden="true"
            pointerEvents="none"
        >
            <Disc
                r={disc.r}
                layout={layout}
                discStyle={entry.discStyle}
                identity={entry.identity}
                coverUrl={entry.coverUrl}
                thumbUrl={entry.thumbUrl}
                accent={entry.accent}
                favourites={entry.face === 'favourites'}
                spinning={false}
            />
        </g>
    );
};
