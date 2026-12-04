import { type DropSpec, REAL_FACE } from '../../stage/layouts/skin/metalParts';
import { px, ratio } from '../svgNumber';
import { RealTex } from '../textures/RealTex';
import { useBlurFilter } from '../textures/realFilters';
import { shadowX } from './light';
import { REAL_DEF, realRef } from './realDefIds';

/** CSS box-shadow 嘅 blur 係 stdDeviation 兩倍 */
const BLUR_PER_DEVIATION = 2;

interface Circle {
    cx: number;
    cy: number;
    r: number;
}

interface RealDropProps extends Circle {
    /** 預覽 px 嘅落影（dx 向右寫，跟光源反轉） */
    drop: DropSpec;
    /** 每預覽 px 幾多設計單位 */
    k: number;
}

/** 圓形落影（設計稿 realDrop）：模糊咗嘅圓，光喺右上，落左下 */
export const RealDrop = ({ cx, cy, r, drop, k }: RealDropProps) => {
    const filter = useBlurFilter(ratio((drop.blur * k) / BLUR_PER_DEVIATION));
    return (
        <circle
            data-part="real-drop"
            cx={px(cx + shadowX(drop.dx * k))}
            cy={px(cy + drop.dy * k)}
            r={px(r)}
            fill={drop.color}
            filter={filter}
        />
    );
};

interface RealRingProps extends Circle {
    stroke: string;
    width: number;
    opacity?: number;
}

/** 只有邊嘅圈（設計稿 ring）：線粗用設計單位 */
export const RealRing = ({ cx, cy, r, stroke, width, opacity }: RealRingProps) => (
    <circle
        cx={px(cx)}
        cy={px(cy)}
        r={px(r)}
        fill="none"
        stroke={stroke}
        strokeWidth={ratio(width)}
        opacity={opacity}
    />
);

interface RealFaceProps extends Circle {
    k: number;
    /** 凹入（電視掣用）：圓邊光暗反轉 */
    sunk?: boolean;
}

/**
 * 拉絲鋁圓面（設計稿 realFace）：拉絲紋理 → 右上柔光 → 圓邊光暗 → 外邊暗線。
 * 細掣、旋鈕面用；電視掣（T-148）都可以用
 */
export const RealFace = ({ cx, cy, r, k, sunk = false }: RealFaceProps) => {
    const { rimInset, rimWidth, edge } = REAL_FACE;
    return (
        <>
            <RealTex name="alu" cx={cx} cy={cy} r={r} />
            <circle cx={px(cx)} cy={px(cy)} r={px(r)} fill={realRef(REAL_DEF.hi)} />
            <RealRing
                cx={cx}
                cy={cy}
                r={r - rimInset * k}
                stroke={realRef(sunk ? REAL_DEF.sunk : REAL_DEF.rim)}
                width={rimWidth * k}
            />
            <RealRing cx={cx} cy={cy} r={r} stroke={edge.color} width={edge.width * k} />
        </>
    );
};
