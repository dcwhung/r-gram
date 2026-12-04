import type { WeightLayout } from '../../stage/layouts';
import { WEIGHT_REAL } from '../../stage/layouts/skin/metalParts';
import { RealDrop, RealRing } from '../metal/RealFace';
import { REAL_DEF, realRef } from '../metal/realDefIds';
import { px, ratio } from '../svgNumber';
import { RealTex } from '../textures/RealTex';

interface RecordWeightProps {
    /** 壓碟半徑（設計單位） */
    r: number;
    weight: WeightLayout;
}

const ORIGIN = { cx: 0, cy: 0 } as const;

/** 倒角同黑色嵌片（嵌片放 ▶ ❚❚；凹入圓邊） */
const BevelAndInlay = ({ r, weight, k }: RecordWeightProps & { k: number }) => {
    const { bevel, inlay } = WEIGHT_REAL;
    const inlayR = r * weight.inlay;
    return (
        <>
            <RealDrop {...ORIGIN} r={bevel.r * k} drop={bevel.drop} k={k} />
            <circle
                r={px(bevel.r * k)}
                fill={realRef(REAL_DEF.bevelWeight)}
                stroke={bevel.stroke}
                strokeWidth={ratio(bevel.width * k)}
            />
            <circle
                data-part="weight-inlay"
                r={px(inlayR)}
                fill={realRef(REAL_DEF.inlay)}
                stroke="#000"
                strokeWidth={ratio(inlay.width * k)}
            />
            <RealRing
                {...ORIGIN}
                r={inlayR - inlay.sunkInset * k}
                stroke={realRef(REAL_DEF.sunk)}
                width={inlay.sunkWidth * k}
                opacity={inlay.sunkOpacity}
            />
        </>
    );
};

/**
 * 唱片壓碟本體（設計稿第 25 版 recordWeightReal()；CR-019 D167，D124 外觀），以原點為中心，冇 icon：
 * 落影 → 拉絲鋁 → 滾花 → 倒角 → 黑色嵌片。▶ ❚❚ 同進度圈（專輯色）喺 WeightFace，不變
 */
export const RecordWeight = ({ r, weight }: RecordWeightProps) => {
    const { previewR, drop, rim, edge, knurl } = WEIGHT_REAL;
    const k = r / previewR;
    return (
        <>
            <g data-part="hub-shadow">
                <RealDrop {...ORIGIN} r={r} drop={drop} k={k} />
            </g>
            <g data-part="weight-side">
                <RealTex name="shadeAlu" {...ORIGIN} r={r} />
            </g>
            <RealRing
                {...ORIGIN}
                r={r - rim.inset * k}
                stroke={realRef(REAL_DEF.rim)}
                width={rim.width * k}
            />
            <RealRing {...ORIGIN} r={r} stroke={edge.color} width={edge.width * k} />
            <g data-part="weight-knurl">
                <RealTex name="knurl" {...ORIGIN} r={knurl.r * k} />
            </g>
            <RealRing {...ORIGIN} r={knurl.r * k} stroke={knurl.color} width={knurl.width * k} />
            <BevelAndInlay r={r} weight={weight} k={k} />
        </>
    );
};
