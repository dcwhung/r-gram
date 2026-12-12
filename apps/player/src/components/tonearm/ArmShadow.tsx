import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';
import { useBlurFilter } from '../textures/realFilters';
import { type ArmTurn, armFrame, COUNTERWEIGHT_AT, HEAD_AT, shadowOffset, turn } from './armFrame';
import { COUNTERWEIGHT_SHADE, HEADSHELL_SHADE } from './armParts';
import { Shapes } from './Shapes';

interface ArmShadowProps {
    /** 唱臂而家嘅角度 */
    deg: number;
    playDeg: number;
    lifted: boolean;
    /** 反向唱臂嘅外層（CR-026 D213）：位移換算返畫面方向 */
    armTurn: ArmTurn;
}

/**
 * 唱臂落影（S-651：光喺右上，影落左下）。喺唱臂轉動組入面：先轉返 −deg、喺畫面方向移位、再轉返 deg，
 * 所以唱臂點轉影都喺左下。三層分開寫 transform：兩層轉動同唱臂一齊過場（轉動途中都抵銷），
 * 位移同升針一齊過場（tonearm.css）
 */
export const ArmShadow = ({ deg, playDeg, lifted, armTurn }: ArmShadowProps) => {
    const { path, shadow } = ARM_SKIN;
    const blur = useBlurFilter(shadow.blur);
    return (
        <g
            data-part="arm-shadow-unturn"
            className="tonearm-shadow-turn"
            style={{ transform: turn(-deg) }}
        >
            <g
                data-part="arm-shadow"
                className="tonearm-shadow"
                style={{ transform: shadowOffset(lifted, armTurn) }}
            >
                <g
                    data-part="arm-shadow-turn"
                    className="tonearm-shadow-turn"
                    style={{ transform: turn(deg) }}
                >
                    <g transform={armFrame(playDeg)} filter={blur} opacity={shadow.opacity}>
                        <path
                            d={path}
                            fill="none"
                            stroke={shadow.color}
                            strokeWidth={shadow.tube}
                        />
                        <g transform={COUNTERWEIGHT_AT} fill={shadow.color}>
                            <Shapes list={COUNTERWEIGHT_SHADE} />
                        </g>
                        <g transform={HEAD_AT} fill={shadow.color}>
                            <Shapes list={HEADSHELL_SHADE} />
                        </g>
                    </g>
                </g>
            </g>
        </g>
    );
};
