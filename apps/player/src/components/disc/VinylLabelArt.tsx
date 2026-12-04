import { type RingSpec, VINYL_REAL } from '../../stage/layouts/skin/vinyl';
import { DEF, ref } from '../metal/defIds';
import { useSvgId } from '../svgId';
import { px, ratio } from '../svgNumber';
import { RealTex } from '../textures/RealTex';
import { blurredRingReach, blurredRingStops } from './blurredRing';
import { DISC_ART_RADIUS as ART, PREVIEW_PX as K } from './discArt';
import type { DiscArtProps } from './discArtTypes';
import { DiscCover } from './DiscCover';
import { ringPath } from './ringPath';
import { HoleEdge } from './VinylParts';
import { VINYL_SHAPE } from './vinylShape';

/**
 * 圓標（跟碟轉）：封面成個縮細做圓標（畫喺半徑 ART，再 scale 去圓標半徑），圓形裁走四角；
 * Favourites 碟係紅色圓標 + logo（設計稿第 21 版補一 labelArt()）
 */
const Label = ({ layout, cover, favourites }: DiscArtProps) => {
    const clipId = useSvgId('label-clip');
    const scale = layout.discStyles.vinylLabel.label;
    const face = favourites
        ? { logo: layout.favouritesLabel, fill: VINYL_SHAPE.favouritesLabel }
        : null;
    return (
        <g data-part="label" transform={`scale(${ratio(scale)})`}>
            <clipPath id={clipId}>
                <circle r={ART} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
                <DiscCover {...cover} favourites={face} />
            </g>
        </g>
    );
};

/** 一條圈（半徑由 r 縮入 inset 預覽 px） */
const Ring = ({ r, spec, stroke }: { r: number; spec: RingSpec; stroke: string }) => (
    <circle
        r={px(r - spec.inset * K)}
        fill="none"
        stroke={stroke}
        strokeOpacity={spec.opacity}
        strokeWidth={px(spec.width * K)}
    />
);

/**
 * 圓標落喺黑膠上嘅影（設計稿模糊咗嘅黑圈）：放射漸變畫同一個橫切面，唔用模糊濾鏡（碟疊入面嘅碟唔可以有，T-131）。
 * 所有碟都以 ART 畫，漸變用碟面座標
 */
const LabelShadow = ({ labelR }: { labelR: number }) => {
    const id = useSvgId('label-shadow');
    const { gap, width, blur, opacity } = VINYL_REAL.labelShadow;
    const ring = { r: labelR + gap * K, width: width * K, blur: blur * K, opacity };
    const reach = px(blurredRingReach(ring));
    return (
        <>
            <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={reach}>
                {blurredRingStops(ring).map(([offset, alpha]) => (
                    <stop key={offset} offset={offset} stopColor="#000" stopOpacity={alpha} />
                ))}
            </radialGradient>
            <circle data-part="label-shadow" r={reach} fill={`url(#${id})`} />
        </>
    );
};

/**
 * 黑膠 + 圓標（設計稿第 25 版 vinylLabelArtReal()；錄音室專輯、Favourites 碟）：坑紋、分軌、扇形反光、
 * 內圈光面係 T-141 嘅 `vinyl` 紋理（一張靜止點陣，碟轉唔使重畫）；圓標跟碟轉，反光唔轉；細碟孔剛好套住中軸
 */
export const VinylLabelArt = (props: DiscArtProps) => {
    const style = props.layout.discStyles.vinylLabel;
    const clipId = useSvgId('disc-clip');
    const labelR = ART * style.label;
    const { labelSunk, labelEdge, rimGlint, outline } = VINYL_REAL;
    return (
        <>
            <clipPath id={clipId} data-part="disc-clip">
                <path clipRule="evenodd" d={ringPath(ART, ART * style.hole)} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
                <g data-part="vinyl-texture">
                    <RealTex name="vinyl" cx={0} cy={0} r={ART} />
                </g>
                <LabelShadow labelR={labelR} />
                <Label {...props} />
                <g data-part="label-rim">
                    <Ring r={labelR} spec={labelSunk} stroke={ref(DEF.sunk)} />
                    <Ring r={labelR} spec={labelEdge} stroke="#000" />
                </g>
            </g>
            <g data-part="vinyl-rim">
                <Ring r={ART} spec={rimGlint} stroke="#fff" />
                <Ring r={ART} spec={outline} stroke="#000" />
            </g>
            <HoleEdge hole={ART * style.hole} />
        </>
    );
};
