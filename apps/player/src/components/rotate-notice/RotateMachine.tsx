import type { CSSProperties } from 'react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';
import { Disc } from '../disc/Disc';
import { Platter } from '../platter/Platter';
import { HubCap } from '../spindle/HubCap';
import { Tonearm } from '../tonearm/Tonearm';
import type { ArmPose } from '../tonearm/armPose';
import { useArmLeadIn } from '../tonearm/useArmLeadIn';
import type { Slot } from './rotateChoreo';
import type { RotateView } from './rotateView';

const { disc } = PHONE_LAYOUT;
const CLIP_ID = 'rotate-machine-clip';
const CLIP_REACH = 4000;
/** 機嘅設計座標原點（碟心對準 L.centre） */
const ORIGIN = { x: L.centre.x - disc.x * L.machineScale, y: L.centre.y - disc.y * L.machineScale };
/** 碟滑入滑出喺機嘅右邊界裁走（設計單位；唱臂唔裁） */
const CLIP_RIGHT = (L.machineRight - ORIGIN.x) / L.machineScale;
/** 臂放喺軸心原點，由外層搬去 L.arm.pivot（再左右反轉、轉 turnDeg） */
const ARM_AT_ORIGIN = { ...PHONE_LAYOUT.arm, x: 0, y: 0, parkDeg: L.arm.parkDeg };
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
        style={{ '--rotate-slide': `${L.slideUnits}px` } as CSSProperties}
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
    const { pivot, turnDeg } = L.arm;
    return (
        <>
            <defs>
                <clipPath id={CLIP_ID} clipPathUnits="userSpaceOnUse">
                    <rect
                        x={-CLIP_REACH}
                        y={-CLIP_REACH}
                        width={CLIP_REACH + CLIP_RIGHT}
                        height={2 * CLIP_REACH}
                    />
                </clipPath>
            </defs>
            <g transform={`translate(${ORIGIN.x} ${ORIGIN.y}) scale(${L.machineScale})`}>
                <g clipPath={`url(#${CLIP_ID})`}>
                    <Platter layout={PHONE_LAYOUT} />
                    {view ? <Record view={view} slot={slot} /> : null}
                </g>
                <g
                    data-part="rotate-arm"
                    transform={`translate(${pivot.x} ${pivot.y}) rotate(${turnDeg}) scale(-1 1)`}
                >
                    <Tonearm
                        arm={ARM_AT_ORIGIN}
                        pose={pose}
                        leadIn={leadIn}
                        glow={view?.glow ?? DEFAULT_GLOW}
                    />
                </g>
            </g>
        </>
    );
};
