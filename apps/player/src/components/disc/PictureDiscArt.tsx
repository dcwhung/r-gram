import { DEF, ref } from '../metal/defIds';
import { useSvgId } from '../svgId';
import { px } from '../svgNumber';
import { DISC_ART_RADIUS as ART } from './discArt';
import type { DiscArtProps } from './discArtTypes';
import { DiscCover } from './DiscCover';
import { ringPath } from './ringPath';
import { Grooves, HoleEdge, VinylSheen } from './VinylParts';
import { VINYL_SHAPE } from './vinylShape';

/** 深色碟邊（設計稿第 21 版補二 PICTURE_RIM）：由封面邊去到碟邊，加一條幼光同兩條邊線 */
const PictureRim = ({ layout }: Pick<DiscArtProps, 'layout'>) => {
    const { cover: coverEdge, rim } = layout.discStyles.pictureDisc;
    const cover = ART * coverEdge;
    const band = { r: px((ART + cover) / 2), fill: 'none' } as const;
    return (
        <>
            <circle
                data-part="picture-rim"
                {...band}
                stroke={rim.fill}
                strokeWidth={px(ART - cover)}
            />
            <circle
                {...band}
                stroke={ref(DEF.sheen)}
                strokeOpacity={rim.shine}
                strokeWidth={px((ART - cover) / 2)}
            />
            <circle
                r={px(cover)}
                fill="none"
                stroke={rim.outline}
                strokeOpacity={VINYL_SHAPE.coverEdge.opacity}
                strokeWidth={VINYL_SHAPE.coverEdge.width}
            />
            <circle
                r={ART}
                fill="none"
                stroke={rim.outline}
                strokeOpacity={VINYL_SHAPE.outline.opacity}
                strokeWidth={VINYL_SHAPE.outline.width}
            />
        </>
    );
};

/**
 * 圖案黑膠（設計稿第 21 版補一、補二 pictureDiscArt()；錄音室專輯以外嘅類別）：封面鋪滿成隻碟（跟碟轉），
 * 面上淡啲嘅坑紋同反光（唔轉），外圈深色碟邊，細碟孔
 */
export const PictureDiscArt = ({ layout, cover, favourites }: DiscArtProps) => {
    const style = layout.discStyles.pictureDisc;
    // 按類別唔會有（♥ 係圓標款）；同設計稿一樣用 Favourites 碟面
    const face = favourites ? { logo: layout.favouritesLogo, fill: ref(DEF.vinyl) } : null;
    const clipId = useSvgId('disc-clip');
    const strength = VINYL_SHAPE.picture;
    return (
        <>
            <clipPath id={clipId} data-part="disc-clip">
                <path clipRule="evenodd" d={ringPath(ART * style.cover, ART * style.hole)} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
                <DiscCover {...cover} favourites={face} />
                <Grooves r={ART} range={style.grooves} strength={strength.grooves} />
                <VinylSheen r={ART} from={style.grooves[0]} strength={strength.sheen} />
                <circle r={px(ART * style.cover)} fill={ref(DEF.sheen)} />
            </g>
            <PictureRim layout={layout} />
            <HoleEdge hole={ART * style.hole} />
        </>
    );
};
