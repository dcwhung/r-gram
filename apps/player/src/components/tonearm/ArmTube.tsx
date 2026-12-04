import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';

/** J 位臂管：同一條路徑由外到內畫幾層（設計稿 ARM_REAL_TUBE） */
export const ArmTube = () => (
    <g fill="none" strokeLinejoin="round">
        {ARM_SKIN.tube.map(({ color, width, ...stroke }) => (
            <path
                key={color}
                d={ARM_SKIN.path}
                stroke={color}
                strokeWidth={width}
                transform={'dx' in stroke ? `translate(${stroke.dx} ${stroke.dy})` : undefined}
                opacity={'opacity' in stroke ? stroke.opacity : undefined}
            />
        ))}
    </g>
);
