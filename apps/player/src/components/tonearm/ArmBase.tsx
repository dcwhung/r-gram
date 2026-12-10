import { BLUR_PER_DEVIATION } from '../../config/units';
import type { StageLayout } from '../../stage/layouts';
import { ARM_SKIN, type ArmDrop } from '../../stage/layouts/skin/tonearm';
import { px } from '../svgNumber';
import { RealTex } from '../textures/RealTex';
import { useBlurFilter } from '../textures/realFilters';
import { ARM_BASE_R } from '../textures/stops';
import { type ArmTurn, screenFrame, sideOffset } from './armFrame';
import { BASE_SCREW } from './armParts';
import { Shapes } from './Shapes';

const { pivot } = ARM_SKIN;

/** 底座落影（設計稿 realDrop）：落左下；反向唱臂換算返外層入面（CR-026 D213） */
const Drop = ({ dx, dy, blur, color, armTurn }: ArmDrop & { armTurn: ArmTurn }) => {
    const filter = useBlurFilter(blur / BLUR_PER_DEVIATION);
    const offset = sideOffset({ x: dx, y: dy }, armTurn);
    return (
        <circle
            cx={px(pivot.x + offset.x)}
            cy={px(pivot.y + offset.y)}
            r={ARM_BASE_R}
            fill={color}
            filter={filter}
        />
    );
};

/**
 * 唱臂底座（唔跟唱臂轉）：兩層落影、拉絲鋁紋理（armBase）、外圈暗線、四粒螺絲。
 * 用設計稿預覽座標畫，外面一層 transform 換算（screenFrame）
 */
export const ArmBase = ({ arm, armTurn }: { arm: StageLayout['arm']; armTurn: ArmTurn }) => {
    const { base, screws } = ARM_SKIN;
    return (
        <g data-part="arm-base" transform={screenFrame(arm)}>
            {base.drops.map((drop) => (
                <Drop key={drop.color} {...drop} armTurn={armTurn} />
            ))}
            <RealTex name="armBase" cx={pivot.x} cy={pivot.y} r={ARM_BASE_R} />
            <circle
                cx={pivot.x}
                cy={pivot.y}
                r={ARM_BASE_R}
                fill="none"
                stroke={base.rim.color}
                strokeWidth={base.rim.width}
            />
            {screws.map(({ x, y, deg }) => (
                <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${deg})`}>
                    <Shapes list={BASE_SCREW} />
                </g>
            ))}
        </g>
    );
};
