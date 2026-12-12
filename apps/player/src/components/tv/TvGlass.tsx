import type { ReactNode } from 'react';
import type { TvLayout } from '../../stage/layouts';
import { type BarrelSpec, TV_SKIN, type TvGleam, tvSkinK } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { useBlurFilter } from '../textures/realFilters';
import { TV_DEF, tvRef } from './tvDefIds';
import { barrel } from './tvShapes';

/* 設計稿第 25 版 tvGlassReal()：玻璃（預覽 px，原點 = 玻璃左上） */

/** 拉長咗嘅反光（Duo 打開・橫側板電視：跟玻璃闊高拉，設計稿 tvGlassRealHv） */
interface Stretched {
    transform?: string;
}

/** 玻璃嘅外觀（手機 TV_SKIN.glass；側板電視 SIDE_TV_SKIN.glass） */
export interface GlassSkin {
    at: { x: number; y: number };
    shape: BarrelSpec;
    edgeMasks: readonly { d: string; fill: string }[];
    rimShade: { width: number; std: number; opacity: number };
    spec: { cx: number; cy: number; rx: number; ry: number } & Stretched;
    gleams: readonly (TvGleam & Stretched)[];
}

/** 機身座標 → 玻璃座標（外面已經 translate 咗去機身左上） */
const glassFrame = (tv: TvLayout, glass: GlassSkin) =>
    `scale(${ratio(tvSkinK(tv.w))}) translate(${glass.at.x} ${glass.at.y})`;

interface GlassProps {
    tv: TvLayout;
    glass?: GlassSkin;
}

/** 管面（關機、片載入前見到嘅深色玻璃）：MV 係疊喺上面嘅 HTML `<video>`（TvScreen） */
export const TvGlass = ({ tv, glass = TV_SKIN.glass }: GlassProps) => (
    <g transform={glassFrame(tv, glass)}>
        <path data-part="tv-glass" d={barrel(glass.shape)} fill={tvRef(TV_DEF.tube)} />
    </g>
);

const Gleam = ({ d, opacity, width, std, round, transform }: TvGleam & Stretched) => (
    <path
        d={d}
        transform={transform}
        fill="none"
        stroke="#fff"
        strokeOpacity={opacity}
        strokeWidth={width}
        strokeLinecap={round ? 'round' : undefined}
        filter={useBlurFilter(std)}
    />
);

/** 玻璃邊嘅暗影：粗線沿玻璃邊模糊（只見到玻璃入面嗰半） */
const RimShade = ({ glass, d }: { glass: GlassSkin; d: string }) => (
    <path
        d={d}
        fill="none"
        stroke="#000"
        strokeWidth={glass.rimShade.width}
        opacity={glass.rimShade.opacity}
        filter={useBlurFilter(glass.rimShade.std)}
    />
);

interface GlassOverProps extends GlassProps {
    /** 玻璃入面、反光上面再畫嘅嘢（側板電視：片下面嘅 MV 資訊） */
    children?: ReactNode;
}

/**
 * 片上面嘅玻璃（另一個 SVG，疊喺 `<video>` 上面，唔收 pointer）：畫面四邊微彎嘅遮罩、暗角、玻璃邊暗影、
 * 左上柔光、跟弧度嘅反光線；全部用 SVG clipPath 剪成玻璃形狀（唔用 CSS clip-path: path()，Safari 唔支援）。
 * 開機／熄機只係縮放片（TvScreen），玻璃唔郁
 */
export const TvGlassOver = ({ tv, glass = TV_SKIN.glass, children }: GlassOverProps) => {
    const d = barrel(glass.shape);
    return (
        <g data-part="tv-glass-over" transform={glassFrame(tv, glass)}>
            <clipPath id={TV_DEF.glassClip}>
                <path d={d} />
            </clipPath>
            <g clipPath={tvRef(TV_DEF.glassClip)}>
                {glass.edgeMasks.map((mask) => (
                    <path key={mask.d} d={mask.d} fill={mask.fill} />
                ))}
                <rect width={glass.shape.w} height={glass.shape.h} fill={tvRef(TV_DEF.vignette)} />
                <RimShade glass={glass} d={d} />
                <ellipse {...glass.spec} fill={tvRef(TV_DEF.spec)} />
                {glass.gleams.map((gleam) => (
                    <Gleam key={gleam.d} {...gleam} />
                ))}
                {children}
            </g>
        </g>
    );
};
