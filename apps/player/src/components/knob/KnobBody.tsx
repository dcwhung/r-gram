import type { StageLayout } from '../../stage/layouts';
import { KNOB_REAL } from '../../stage/layouts/skin/metalParts';
import { RealDrop, RealFace, RealRing } from '../metal/RealFace';
import { REAL_DEF, realRef } from '../metal/realDefIds';
import { px, ratio } from '../svgNumber';
import { RealTex } from '../textures/RealTex';

/** 旋鈕每預覽 px 幾多設計單位（設計稿 knobReal 嘅 k） */
export const knobK = (knob: StageLayout['knob']): number => knob.r / KNOB_REAL.previewR;

/**
 * 旋鈕身（設計稿第 25 版 knobReal()；CR-019 D167）：外圈光邊同淺影 → 兩層落影 → 滾花外圈 →
 * 倒角 → 拉絲鋁面。指針喺 Knob（專輯色，D171）
 */
export const KnobBody = ({ knob }: Pick<StageLayout, 'knob'>) => {
    const { outerRings, drops, knurlEdge, bevel, face } = KNOB_REAL;
    const k = knobK(knob);
    const at = { cx: knob.x, cy: knob.y };
    return (
        <g data-part="knob-body">
            {outerRings.map((ring) => (
                <RealRing
                    key={ring.r}
                    {...at}
                    r={knob.r + ring.r * k}
                    stroke={ring.color}
                    width={ring.width * k}
                />
            ))}
            {drops.map((drop) => (
                <RealDrop key={drop.blur} {...at} r={knob.r} drop={drop} k={k} />
            ))}
            <g data-part="knob-knurl">
                <RealTex name="knurl" {...at} r={knob.r} />
            </g>
            <RealRing {...at} r={knob.r} stroke={knurlEdge.color} width={knurlEdge.width * k} />
            <RealDrop {...at} r={bevel.r * k} drop={bevel.drop} k={k} />
            <circle
                {...at}
                r={px(bevel.r * k)}
                fill={realRef(REAL_DEF.bevelKnob)}
                stroke={bevel.stroke}
                strokeWidth={ratio(bevel.width * k)}
            />
            <RealFace {...at} r={face * k} k={k} />
        </g>
    );
};
