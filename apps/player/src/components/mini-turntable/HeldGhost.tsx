import type { CSSProperties } from 'react';
import type { DialEntry } from '../../app/dialView';
import { orbitPose } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { Disc } from '../disc/Disc';
import { px, ratio } from '../svgNumber';
import './machineSwap.css';

/** 手上隻碟滑去碟疊邊一格（設計稿 heldGhost()：字母盤打開時前兩隻碟嘅位，左上） */
const STACK_PLACE = -2;

const placeAt = (x: number, y: number, scale: number) =>
    `translate(${px(x)}px, ${px(y)}px) scale(${ratio(scale)})`;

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
    const { disc } = layout;
    const pose = orbitPose(layout, STACK_PLACE, true);
    const to = placeAt(pose.x, pose.y, pose.r / disc.r);
    const style = {
        '--held-from': placeAt(disc.x, disc.y, 1),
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
                coverUrl={entry.coverUrl}
                thumbUrl={entry.thumbUrl}
                accent={entry.accent}
                favourites={entry.face === 'favourites'}
                spinning={false}
            />
        </g>
    );
};
