import { DISC_ART_RADIUS as ART } from './discArt';
import { useVinylLayerHref } from './vinylLayerCache';
import { useVinylLayerRequest, type VinylLayerLayout } from './useVinylLayerRequest';

/**
 * 圖案黑膠靜止嘅一層（淡啲嘅坑紋、反光）：一張圖，鋪滿半徑 ART，唔跟碟轉（S-305）。
 * 所有圖案碟共用同一張（大細跟呢部機，S-307；開 app 已經預先砌好，S-313）；未光柵化好之前係同一份 SVG 嘅向量圖
 */
export const VinylLayer = ({ layout }: { layout: VinylLayerLayout }) => {
    const href = useVinylLayerHref(useVinylLayerRequest(layout));
    return (
        <image
            data-part="vinyl-layer"
            href={href}
            x={-ART}
            y={-ART}
            width={ART * 2}
            height={ART * 2}
            aria-hidden="true"
        />
    );
};
