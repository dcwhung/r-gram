import { useMemo } from 'react';
import type { StageLayout } from '../../stage/layouts';
import { DISC_ART_RADIUS as ART } from './discArt';
import { SHADOW_LAYER, shadowLayerRequest } from './shadowLayer';
import { useRasterPx } from './useVinylLayerRequest';
import type { VinylStyle } from './vinylLayer';
import { useVinylLayerHref } from './vinylLayerCache';

interface DiscShadowProps {
    layout: Pick<StageLayout, 'disc' | 'discStyles'>;
    style: VinylStyle;
}

/** 碟嘅落影（T-131）：每款共用嘅一張圖（同向量落影一樣），冇模糊濾鏡；比碟大 margin */
export const DiscShadow = ({ layout, style }: DiscShadowProps) => {
    const discSize = useRasterPx(layout);
    const request = useMemo(
        () => shadowLayerRequest(layout, style, discSize),
        [layout, style, discSize],
    );
    const extent = ART + SHADOW_LAYER.margin;
    return (
        <image
            data-part="shadow"
            href={useVinylLayerHref(request)}
            x={-extent}
            y={-extent}
            width={extent * 2}
            height={extent * 2}
            aria-hidden="true"
        />
    );
};
