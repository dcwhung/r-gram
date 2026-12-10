import { PHONE_LAYOUT } from '../../stage/layouts';
import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';
import { cssVars } from '../../utils/cssVars';
import { Disc } from '../disc/Disc';
import { Platter } from '../platter/Platter';
import { HubCap } from '../spindle/HubCap';
import { sideArm } from '../tonearm/armFrame';
import { Tonearm } from '../tonearm/Tonearm';
import type { ArmPose } from '../tonearm/armPose';
import { useArmLeadIn } from '../tonearm/useArmLeadIn';
import type { Slot } from './rotateChoreo';
import type { RotateView } from './rotateView';

const { disc } = PHONE_LAYOUT;
const CLIP_ID = 'rotate-machine-clip';
/** 機嘅設計座標原點（碟心對準 L.centre） */
const ORIGIN = { x: L.centre.x - disc.x * L.machineScale, y: L.centre.y - disc.y * L.machineScale };
/** 碟滑入滑出喺機嘅右邊界裁走（設計單位；唱臂唔裁） */
const CLIP_RIGHT = (L.machineRight - ORIGIN.x) / L.machineScale;
/** 反向唱臂（CR-026 D214）：軸心 L.arm.pivot、左右反轉、轉 turnDeg，由唱臂元件做 */
const SIDE_ARM = sideArm(PHONE_LAYOUT.arm, L.arm);
const DEFAULT_GLOW = 'var(--color-glow)';

export interface RotateMachineProps {
    view: RotateView | null;
    pose: ArmPose;
    slot: Slot;
}

const Record = ({ view, slot }: { view: RotateView; slot: Slot }) => (
    <g
        className="rotate-disc"
        data-slot={slot}
        style={cssVars({ '--rotate-slide': `${L.slideUnits}px` })}
    >
        <g transform={`translate(${disc.x} ${disc.y})`}>
            <Disc
                r={disc.r}
                layout={PHONE_LAYOUT}
                discStyle={view.discStyle}
                identity={view.identity}
                coverUrl={view.coverUrl}
                thumbUrl={view.thumbUrl}
                accent={view.accent}
                favourites={view.face === 'favourites'}
                spinning={view.spinning && slot === 'centre'}
            />
        </g>
        <HubCap layout={PHONE_LAYOUT} />
    </g>
);

/** 唱片機：轉盤、碟（滑入滑出）、反向嘅唱臂（J 位反轉，唱針落喺碟嘅右上） */
export const RotateMachine = ({ view, pose, slot }: RotateMachineProps) => {
    const leadIn = useArmLeadIn(pose);
    return (
        <>
            <defs>
                <clipPath id={CLIP_ID} clipPathUnits="userSpaceOnUse">
                    <rect
                        x={-L.clipReach}
                        y={-L.clipReach}
                        width={L.clipReach + CLIP_RIGHT}
                        height={2 * L.clipReach}
                    />
                </clipPath>
            </defs>
            <g transform={`translate(${ORIGIN.x} ${ORIGIN.y}) scale(${L.machineScale})`}>
                <g clipPath={`url(#${CLIP_ID})`}>
                    <Platter layout={PHONE_LAYOUT} />
                    {view ? <Record view={view} slot={slot} /> : null}
                </g>
                <g data-part="rotate-arm">
                    <Tonearm
                        arm={SIDE_ARM}
                        side="left"
                        turnDeg={L.arm.turnDeg}
                        pose={pose}
                        leadIn={leadIn}
                        glow={view?.glow ?? DEFAULT_GLOW}
                    />
                </g>
            </g>
        </>
    );
};
