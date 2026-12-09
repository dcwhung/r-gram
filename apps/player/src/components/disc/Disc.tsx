import type { ComponentType } from 'react';
import { ratio } from '../svgNumber';
import { useBlurFilter } from '../textures/realFilters';
import { CdArt } from './CdArt';
import './disc.css';
import { DISC_ART, DISC_ART_RADIUS as ART, DISC_SHADOW_TRANSFORM } from './discArt';
import type { DiscArtProps, DiscLayout } from './discArtTypes';
import type { DiscCoverProps } from './DiscCover';
import { brandFaceFor, type DiscIdentity } from './discFace';
import { DiscShadow } from './DiscShadow';
import { DISC_STYLE, type DiscStyle } from './discStyle';
import { PictureDiscArt } from './PictureDiscArt';
import { ringPath } from './ringPath';
import { useDiscLook } from './useDiscLook';
import { VinylLabelArt } from './VinylLabelArt';

interface DiscProps extends Omit<DiscCoverProps, 'favourites' | 'brand'> {
    r: number;
    layout: DiscLayout;
    /** 碟款（D123；`discStyleFor()`）；單曲冇封面或者失敗會改用黑膠 + 圓標（D196） */
    discStyle: DiscStyle;
    /** 真碟揀冇封面／失敗碟面要嘅嘢（T-158）；Favourites 碟、冇畀 = 淨係封面 */
    identity?: DiscIdentity | null;
    /** 判斷封面失敗用嘅網址（W-095）；冇畀 = 要畫嘅縮圖同大封面 */
    failureUrls?: readonly (string | null)[];
    /** Favourites 碟（♥）：自己嘅碟面，唔用封面 */
    favourites?: boolean;
    /** 落影用每款共用嘅靜止圖（碟疊入面嘅碟，T-131）：冇模糊濾鏡。CD 開關唔用 */
    stillShadow?: boolean;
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

/** 向量落影：模糊嘅環，向左下少少（光源喺右上）；碟貼住唱盤，影細而實（第 25 版 discShadeReal） */
const VectorShadow = ({ layout, discStyle }: Pick<DiscProps, 'layout' | 'discStyle'>) => (
    <path
        data-part="shadow"
        fillRule="evenodd"
        d={ringPath(ART, ART * discHole(layout, discStyle))}
        fill="#000"
        opacity={DISC_ART.shadowOpacity}
        filter={useBlurFilter(DISC_ART.shadowBlur)}
        transform={DISC_SHADOW_TRANSFORM}
    />
);

/**
 * 一隻碟，以原點為中心（位置由外層 transform 決定）：落影 + 該款碟面（設計稿 discArt()）。
 * 碟係穿嘅（碟孔），中軸、唱片壓碟／唱片夾唔屬於隻碟（Functional Spec CR-002、D124）。
 * 同設計稿一樣以半徑 ART 畫，再 scale 去 r：線粗、落影下移同模糊都跟住碟嘅大細縮放。
 * 碟疊入面嘅碟（`stillShadow`，T-131）：落影係每款共用嘅靜止圖，冇模糊濾鏡（碟郁嗰陣唔使每格重新模糊）
 */
export const Disc = (props: DiscProps) => {
    const {
        r,
        layout,
        discStyle,
        identity = null,
        favourites = false,
        stillShadow = false,
        failureUrls,
        ...cover
    } = props;
    const look = useDiscLook({
        identity,
        discStyle,
        failureUrls: failureUrls ?? [cover.thumbUrl ?? null, cover.coverUrl],
    });
    const brand = brandFaceFor({
        look,
        identity,
        accent: cover.accent,
        brand: layout.brandLabel,
        discStyles: layout.discStyles,
    });
    const Art = ART_FOR[look.style];
    return (
        <g
            data-part="disc-art"
            data-style={look.style}
            data-face={look.face}
            transform={`scale(${ratio(r / ART)})`}
        >
            {stillShadow && look.style !== DISC_STYLE.CD ? (
                <DiscShadow layout={layout} style={look.style} />
            ) : (
                <VectorShadow layout={layout} discStyle={look.style} />
            )}
            <Art
                layout={layout}
                cover={{ ...cover, brand: brand && { ...brand, layout: layout.brandLabel } }}
                favourites={favourites}
            />
        </g>
    );
};
