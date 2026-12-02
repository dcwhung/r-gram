import type { WeightLayout } from '../../stage/layouts';
import { sectorPath } from '../disc/sectorPath';
import { DEF, ref } from '../metal/defIds';
import { Metal } from '../metal/Metal';
import { px } from '../svgNumber';
import { WEIGHT_SHAPE } from './weightShape';

interface RecordWeightProps {
    /** 壓碟半徑（設計單位） */
    r: number;
    weight: WeightLayout;
}

/** 車床面上一圈圈車紋（一明一暗）同左上反光 */
const TurnedTop = ({ r, weight }: RecordWeightProps) => {
    const { turned, glare } = WEIGHT_SHAPE;
    return (
        <>
            {weight.turned.map((k, i) => {
                const dark = i % 2 === 1;
                return (
                    <circle
                        key={k}
                        r={px(r * k)}
                        fill="none"
                        stroke={dark ? '#000' : '#fff'}
                        strokeOpacity={dark ? turned.dark : turned.light}
                        strokeWidth={turned.width}
                    />
                );
            })}
            <path
                d={sectorPath(r * weight.inlay, r * weight.top, glare.fromDeg, glare.toDeg)}
                fill="#fff"
                opacity={glare.opacity}
                filter={ref(DEF.glow)}
            />
        </>
    );
};

/**
 * 唱片壓碟本體（設計稿第 21 版補一 recordWeight()；D124），以原點為中心，冇 icon：
 * 滾花邊（側面）→ 車床面（車紋 + 左上反光）→ 中間黑色嵌片（放 ▶ ❚❚，陽極氧化）
 */
export const RecordWeight = ({ r, weight }: RecordWeightProps) => {
    const { side, knurl, top, bevel } = WEIGHT_SHAPE;
    const inlay = r * weight.inlay;
    return (
        <>
            <circle
                data-part="weight-side"
                r={px(r)}
                fill={ref(DEF.cylinder)}
                stroke={side.stroke}
                strokeWidth={side.width}
            />
            <circle
                data-part="weight-knurl"
                r={px(r * knurl.r)}
                fill="none"
                stroke={knurl.stroke}
                strokeOpacity={knurl.opacity}
                strokeWidth={px(r * knurl.width)}
                strokeDasharray={knurl.dash}
            />
            <Metal cx={0} cy={0} r={r * weight.top} {...top} shadow={false} />
            <TurnedTop r={r} weight={weight} />
            <circle
                r={px(inlay + bevel.gap)}
                fill="none"
                stroke="#fff"
                strokeOpacity={bevel.opacity}
                strokeWidth={bevel.width}
            />
            <circle data-part="weight-inlay" r={px(inlay)} fill={ref(DEF.clamp)} />
        </>
    );
};
