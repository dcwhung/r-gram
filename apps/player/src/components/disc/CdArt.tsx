import type { StageLayout } from '../../stage/layouts';
import { DEF, ref } from '../metal/defIds';
import { useSvgId } from '../svgId';
import { px } from '../svgNumber';
import { DISC_ART, DISC_ART_RADIUS as ART } from './discArt';
import type { DiscArtProps } from './discArtTypes';
import { DiscCover } from './DiscCover';
import { ringPath } from './ringPath';

/** 膠圈同碟孔嘅線（設計稿 cdArt()：v16 finishDisc） */
const HubRings = ({ hub }: { hub: StageLayout['hub'] }) => {
    const clear = ART * hub.clear;
    const hole = ART * hub.clamp;
    const { clearEdge, clearInner, holeWidth } = DISC_ART;
    const line = { fill: 'none', stroke: '#000' } as const;
    return (
        <>
            <circle
                r={px((clear + hole) / 2)}
                fill="none"
                stroke="rgb(150,154,162)"
                strokeOpacity=".32"
                strokeWidth={px(clear - hole)}
            />
            <circle
                data-part="clear-edge"
                r={px(clear - clearEdge.inset)}
                fill="none"
                stroke="#fff"
                strokeOpacity=".75"
                strokeWidth={clearEdge.width}
            />
            <circle
                data-part="clear-inner"
                {...line}
                r={px(ART * (hub.clear - clearInner.inset))}
                strokeOpacity=".3"
                strokeWidth={clearInner.width}
            />
            <circle
                data-part="hole"
                {...line}
                r={px(hole)}
                strokeOpacity=".4"
                strokeWidth={holeWidth}
            />
        </>
    );
};

/**
 * CD（第 20 版原樣，設計稿 cdArt()；T-119 之後只做開關）：碟係空心，封面由銀邊去到透明膠圈，
 * 膠圈入面係穿嘅碟孔，見到下面
 */
export const CdArt = ({ layout, cover, favourites }: DiscArtProps) => {
    const { hub } = layout;
    const clipId = useSvgId('disc-clip');
    const rim = ART * hub.rim;
    const face = favourites ? { logo: layout.favouritesLogo, fill: ref(DEF.vinyl) } : null;
    return (
        <>
            <clipPath id={clipId} data-part="disc-clip">
                <path clipRule="evenodd" d={ringPath(rim, ART * hub.clear)} />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
                <DiscCover {...cover} favourites={face} />
                <circle r={px(rim)} fill={ref(DEF.sheen)} />
            </g>
            <circle
                r={px((ART + rim) / 2)}
                fill="none"
                stroke={ref(DEF.bevel)}
                strokeWidth={px(ART - rim)}
            />
            <circle
                data-part="edge"
                r={ART}
                fill="none"
                stroke="#777"
                strokeOpacity=".6"
                strokeWidth={DISC_ART.edgeWidth}
            />
            <HubRings hub={hub} />
        </>
    );
};
