import { DEF, ref } from '../metal/defIds';
import { useSvgId } from '../svgId';
import { px, ratio } from '../svgNumber';
import { DISC_ART_RADIUS as ART } from './discArt';
import type { DiscArtProps } from './discArtTypes';
import { DiscCover } from './DiscCover';
import { ringPath } from './ringPath';
import { Grooves, HoleEdge, VinylSheen } from './VinylParts';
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

/**
 * 黑膠 + 圓標（設計稿第 21 版補一 vinylLabelArt()；錄音室專輯、Favourites 碟）：黑色碟面有坑紋同反光，
 * 封面縮做碟芯圓標（跟碟轉，反光唔轉），細碟孔剛好套住中軸
 */
export const VinylLabelArt = (props: DiscArtProps) => {
    const style = props.layout.discStyles.vinylLabel;
    const clipId = useSvgId('disc-clip');
    const { edgeColour, outline: labelLine } = VINYL_SHAPE.label;
    const labelR = ART * style.label;
    return (
        <>
            <clipPath id={clipId} data-part="disc-clip">
                <path clipRule="evenodd" d={ringPath(ART, ART * style.hole)} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
                <circle data-part="vinyl-base" r={ART} fill={ref(DEF.vinyl)} />
                <Grooves r={ART} range={style.grooves} />
                <circle
                    r={px((ART * (style.edge + 1)) / 2)}
                    fill="none"
                    stroke={edgeColour}
                    strokeWidth={px(ART * (1 - style.edge))}
                />
                <Label {...props} />
                <circle
                    r={px(labelR - labelLine.inset)}
                    fill="none"
                    stroke="#000"
                    strokeOpacity={labelLine.opacity}
                    strokeWidth={labelLine.width}
                />
                <VinylSheen r={ART} from={style.grooves[0]} />
            </g>
            <circle
                r={ART}
                fill="none"
                stroke="#000"
                strokeOpacity={VINYL_SHAPE.outline.opacity}
                strokeWidth={VINYL_SHAPE.outline.width}
            />
            <HoleEdge hole={ART * style.hole} />
        </>
    );
};
