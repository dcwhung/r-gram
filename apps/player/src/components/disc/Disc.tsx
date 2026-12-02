import type { ComponentType } from 'react';
import { DEF, ref } from '../metal/defIds';
import { ratio } from '../svgNumber';
import { CdArt } from './CdArt';
import './disc.css';
import { DISC_ART, DISC_ART_RADIUS as ART } from './discArt';
import type { DiscArtProps, DiscLayout } from './discArtTypes';
import type { DiscCoverProps } from './DiscCover';
import { DISC_STYLE, type DiscStyle } from './discStyle';
import { PictureDiscArt } from './PictureDiscArt';
import { ringPath } from './ringPath';
import { VinylLabelArt } from './VinylLabelArt';

interface DiscProps extends Omit<DiscCoverProps, 'favourites'> {
    r: number;
    layout: DiscLayout;
    /** 碟款（D123；`discStyleFor()`） */
    discStyle: DiscStyle;
    /** Favourites 碟（♥）：自己嘅碟面，唔用封面 */
    favourites?: boolean;
}

/** 設計稿 DISC_ART：每款碟面 */
const ART_FOR: Readonly<Record<DiscStyle, ComponentType<DiscArtProps>>> = {
    [DISC_STYLE.VINYL_LABEL]: VinylLabelArt,
    [DISC_STYLE.PICTURE_DISC]: PictureDiscArt,
    [DISC_STYLE.CD]: CdArt,
};

/** 碟孔半徑（以碟半徑做 1）：黑膠細孔；CD 大孔（= 唱片夾） */
export const discHole = (layout: DiscLayout, style: DiscStyle): number => {
    if (style === DISC_STYLE.VINYL_LABEL) return layout.discStyles.vinylLabel.hole;
    if (style === DISC_STYLE.PICTURE_DISC) return layout.discStyles.pictureDisc.hole;
    return layout.hub.clamp;
};

/**
 * 一隻碟，以原點為中心（位置由外層 transform 決定）：落影 + 該款碟面（設計稿 discArt()）。
 * 碟係穿嘅（碟孔），中軸、唱片壓碟／唱片夾唔屬於隻碟（Functional Spec CR-002、D124）。
 * 同設計稿一樣以半徑 ART 畫，再 scale 去 r：線粗、落影下移同模糊都跟住碟嘅大細縮放。
 */
export const Disc = ({ r, layout, discStyle, favourites = false, ...cover }: DiscProps) => {
    const Art = ART_FOR[discStyle];
    return (
        <g data-part="disc-art" data-style={discStyle} transform={`scale(${ratio(r / ART)})`}>
            <path
                data-part="shadow"
                fillRule="evenodd"
                d={ringPath(ART, ART * discHole(layout, discStyle))}
                fill="#000"
                opacity=".3"
                filter={ref(DEF.shadowLarge)}
                transform={`translate(0 ${DISC_ART.shadowDrop})`}
            />
            <Art layout={layout} cover={cover} favourites={favourites} />
        </g>
    );
};
