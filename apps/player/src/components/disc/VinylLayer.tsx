import { useMemo } from 'react';
import type { DiscStylesLayout } from '../../stage/layouts';
import { DISC_ART_RADIUS as ART } from './discArt';
import { type VinylStyle, vinylLayerMarkup } from './vinylLayer';
import { useVinylLayerHref } from './vinylLayerCache';

interface VinylLayerProps {
    styles: DiscStylesLayout;
    style: VinylStyle;
}

/**
 * 黑膠碟面靜止嘅一層（坑紋、碟邊、反光）：一張圖，鋪滿半徑 ART，唔跟碟轉（S-305）。
 * 每款碟共用同一張；未光柵化好之前係同一份 SVG 嘅向量圖
 */
export const VinylLayer = ({ styles, style }: VinylLayerProps) => {
    const markup = useMemo(() => vinylLayerMarkup(styles, style), [styles, style]);
    const href = useVinylLayerHref(markup);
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
