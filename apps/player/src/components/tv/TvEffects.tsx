import type { ReactNode } from 'react';
import type { TvShadow } from '../../stage/layouts/skin/tv';
import { shadowX } from '../metal/light';
import { ratio } from '../svgNumber';
import { type InsetSpec, useBlurFilter, useInsetFilter } from '../textures/realFilters';

/* 擬真電視（T-148）共用嘅效果：形狀當子元素傳入，唔寫 fill（跟外面嘅 <g>） */

interface ShadowOfProps {
    shadow: TvShadow;
    children: ReactNode;
}

/** 成個形狀嘅落影：dx 跟光源反轉（光喺右上，影落左下）、模糊 */
export const ShadowOf = ({ shadow, children }: ShadowOfProps) => {
    const filter = useBlurFilter(shadow.std);
    return (
        <g
            data-part="tv-shadow"
            transform={`translate(${ratio(shadowX(shadow.dx))} ${shadow.dy})`}
            fill={shadow.color}
            opacity={shadow.opacity}
            filter={filter}
        >
            {children}
        </g>
    );
};

interface BlurredProps {
    std: number;
    fill?: string;
    opacity?: number;
    children: ReactNode;
}

/** 唔移位嘅模糊（光暈、柔光條） */
export const Blurred = ({ std, fill, opacity, children }: BlurredProps) => (
    <g fill={fill} opacity={opacity} filter={useBlurFilter(std)}>
        {children}
    </g>
);

/** 內陰影（CSS inset box-shadow）：只出陰影，疊喺形狀上面；方向照設計稿 */
export const InsetOf = ({ spec, children }: { spec: InsetSpec; children: ReactNode }) => (
    <g fill="#000" filter={useInsetFilter(spec)}>
        {children}
    </g>
);

/** 同一個形狀疊幾層內陰影 */
export const Insets = ({ specs, children }: { specs: readonly InsetSpec[]; children: ReactNode }) =>
    specs.map((spec) => (
        <InsetOf key={`${spec.dx},${spec.dy},${spec.color}`} spec={spec}>
            {children}
        </InsetOf>
    ));
