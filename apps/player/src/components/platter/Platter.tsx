import { useMemo } from 'react';
import type { StageLayout } from '../../stage/layouts';
import { useRasterPx } from '../disc/useVinylLayerRequest';
import { useVinylLayerHref } from '../disc/vinylLayerCache';
import { DEF, ref } from '../metal/defIds';
import { Shadow } from '../metal/Metal';
import { px } from '../svgNumber';
import { RealTex } from '../textures/RealTex';
import { platterShadowExtent, platterShadowRequest } from './platterShadow';

/**
 * 鋼中軸嘅形狀（設計稿第 21 版補一 spindlePin()）。「× pin」= 以幾何表 `spindlePin` 做 1：
 * 鋼針半徑、落影偏移同深淺、邊線、左上反光點嘅位置（向左、向上）同半徑
 */
const PIN_SHAPE = {
    r: 0.85,
    shadow: { dx: 2, dy: 4, opacity: 0.35 },
    outline: { colour: '#4d4f55', width: 1.2 },
    glint: { left: 0.25, up: 0.28, r: 0.2, opacity: 0.8 },
} as const;

type PlatterLayout = Pick<StageLayout, 'disc' | 'platter' | 'spindlePin'>;

/** 轉盤中軸（鋼針，T-119、D124）：剛好穿過黑膠嘅細孔；壓碟淡出就見到 */
const SpindlePin = ({ disc, spindlePin }: Pick<PlatterLayout, 'disc' | 'spindlePin'>) => {
    const { r, shadow, outline, glint } = PIN_SHAPE;
    const radius = px(spindlePin * r);
    return (
        <g data-part="spindle-pin">
            <Shadow cx={disc.x} cy={disc.y} r={radius} {...shadow} />
            <circle
                data-part="pin-steel"
                cx={disc.x}
                cy={disc.y}
                r={radius}
                fill={ref(DEF.ball)}
                stroke={outline.colour}
                strokeWidth={outline.width}
            />
            <circle
                data-part="pin-glint"
                cx={px(disc.x - spindlePin * glint.left)}
                cy={px(disc.y - spindlePin * glint.up)}
                r={px(spindlePin * glint.r)}
                fill="#fff"
                opacity={glint.opacity}
            />
        </g>
    );
};

/** 兩層落影（設計稿 realDrop() × 2，向左下）：一張預先砌好嘅圖，唔係即場模糊濾鏡 */
const PlatterShadow = ({ layout }: { layout: PlatterLayout }) => {
    const discPx = useRasterPx(layout);
    const request = useMemo(() => platterShadowRequest(layout, discPx), [layout, discPx]);
    const extent = platterShadowExtent(layout);
    return (
        <image
            data-part="platter-shadow"
            href={useVinylLayerHref(request)}
            x={layout.disc.x - extent}
            y={layout.disc.y - extent}
            width={extent * 2}
            height={extent * 2}
            aria-hidden="true"
        />
    );
};

/**
 * 轉盤（設計稿第 25 版 platterReal()）：兩層向左下嘅落影（光源喺右上；一張圖）+ T-143 `platter` 紋理（拉絲錐形漸變、
 * 幼紋、邊唇；一張靜止點陣）；碟放上去只見到外面一圈；正中有鋼中軸
 */
export const Platter = ({ layout }: { layout: PlatterLayout }) => {
    const { disc, platter } = layout;
    return (
        <>
            <PlatterShadow layout={layout} />
            <RealTex name="platter" cx={disc.x} cy={disc.y} r={platter.r} />
            <SpindlePin disc={disc} spindlePin={layout.spindlePin} />
        </>
    );
};
