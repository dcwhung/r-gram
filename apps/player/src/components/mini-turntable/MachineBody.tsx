import type { MiniView } from '../../app/miniView';
import type { StageLayout } from '../../stage/layouts';
import { Disc } from '../disc/Disc';
import { Platter } from '../platter/Platter';
import { HubCap } from '../spindle/HubCap';

export type MachineLook = Pick<
    MiniView,
    'discStyle' | 'identity' | 'coverUrl' | 'thumbUrl' | 'accent' | 'face'
>;

interface MachineBodyProps {
    layout: StageLayout;
    /** 載入嘅碟嘅樣 */
    look: MachineLook;
    spinning: boolean;
}

/**
 * 唱片機嘅身（冇唱臂）：轉盤、載入嘅碟、唱片壓碟，以設計單位畫喺大唱片機嘅位置（設計稿 machineGhost()、
 * miniTurntable() 共用嘅部分）。細唱片機同過場嘅替身都係佢，再成組 transform
 */
export const MachineBody = ({ layout, look, spinning }: MachineBodyProps) => (
    <>
        <Platter layout={layout} />
        <g transform={`translate(${layout.disc.x} ${layout.disc.y})`}>
            <Disc
                r={layout.disc.r}
                layout={layout}
                discStyle={look.discStyle}
                identity={look.identity}
                coverUrl={look.coverUrl}
                thumbUrl={look.thumbUrl}
                accent={look.accent}
                favourites={look.face === 'favourites'}
                spinning={spinning}
            />
        </g>
        <HubCap layout={layout} />
    </>
);
