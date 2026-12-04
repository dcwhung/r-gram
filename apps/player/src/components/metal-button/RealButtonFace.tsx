import type { StageLayout } from '../../stage/layouts';
import { BUTTON_REAL } from '../../stage/layouts/skin/metalParts';
import { Icon, type IconName } from '../icons/Icon';
import { PAPER } from '../metal/paper';
import { RealDrop, RealFace } from '../metal/RealFace';
import { REAL_DEF, realRef } from '../metal/realDefIds';
import { px, ratio } from '../svgNumber';

interface RealButtonFaceProps {
    x: number;
    y: number;
    icon: IconName;
    lit: boolean;
    glow: string;
    metrics: StageLayout['buttons'];
}

/** 停用時蓋住粒掣嘅象牙色（底色中間色標） */
const VEIL_COLOR = PAPER.stops[1][0];

/**
 * 細掣本體（設計稿第 25 版 buttonReal()）：兩層落影 → 倒角銀圈 → 拉絲鋁面 → 凹刻 icon
 * （白色錯位 + 深色 icon；著燈 = 專輯色，D176）
 */
export const RealButtonFace = ({ x, y, icon, lit, glow, metrics }: RealButtonFaceProps) => {
    const { previewR, drops, bevel, face, emboss } = BUTTON_REAL;
    const { r, iconSize } = metrics;
    const k = r / previewR;
    return (
        <>
            {drops.map((drop) => (
                <RealDrop key={drop.blur} cx={x} cy={y} r={r} drop={drop} k={k} />
            ))}
            <circle
                data-part="button-bevel"
                cx={x}
                cy={y}
                r={r}
                fill={realRef(REAL_DEF.bevel)}
                stroke={bevel.stroke}
                strokeWidth={ratio(bevel.width * k)}
            />
            <RealFace cx={x} cy={y} r={face * k} k={k} />
            <g data-part="icon-emboss" opacity={emboss.opacity}>
                <Icon
                    name={icon}
                    cx={px(x + emboss.dx * k)}
                    cy={px(y + emboss.dy * k)}
                    size={iconSize}
                    color={emboss.color}
                />
            </g>
            <Icon name={icon} cx={x} cy={y} size={iconSize} color={lit ? glow : BUTTON_REAL.icon} />
        </>
    );
};

/** 停用：蓋一個象牙色半透明圓（設計稿 buttonReal） */
export const ButtonDisabledVeil = ({ x, y, r }: { x: number; y: number; r: number }) => (
    <circle
        data-part="disabled-veil"
        cx={x}
        cy={y}
        r={r + BUTTON_REAL.disabled.grow}
        fill={VEIL_COLOR}
        opacity={BUTTON_REAL.disabled.opacity}
    />
);
