import type { TvLayout } from '../../stage/layouts';
import { TV_SKIN, type TvGleam, tvSkinK } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { useBlurFilter } from '../textures/realFilters';
import { TV_DEF, tvRef } from './tvDefIds';
import { barrel } from './tvShapes';

/* 設計稿第 25 版 tvGlassReal()：玻璃（預覽 px，原點 = 玻璃左上） */
const { glass } = TV_SKIN;
const GLASS = barrel(glass.shape);
const { w: GLASS_W, h: GLASS_H } = glass.shape;

/** 機身座標 → 玻璃座標（外面已經 translate 咗去機身左上） */
const glassFrame = (tv: TvLayout) =>
    `scale(${ratio(tvSkinK(tv.w))}) translate(${glass.at.x} ${glass.at.y})`;

/** 管面（關機、片載入前見到嘅深色玻璃）：MV 係疊喺上面嘅 HTML `<video>`（TvScreen） */
export const TvGlass = ({ tv }: { tv: TvLayout }) => (
    <g transform={glassFrame(tv)}>
        <path data-part="tv-glass" d={GLASS} fill={tvRef(TV_DEF.tube)} />
    </g>
);

const Gleam = ({ d, opacity, width, std, round }: TvGleam) => (
    <path
        d={d}
        fill="none"
        stroke="#fff"
        strokeOpacity={opacity}
        strokeWidth={width}
        strokeLinecap={round ? 'round' : undefined}
        filter={useBlurFilter(std)}
    />
);

/** 玻璃邊嘅暗影：粗線沿玻璃邊模糊（只見到玻璃入面嗰半） */
const RimShade = () => (
    <path
        d={GLASS}
        fill="none"
        stroke="#000"
        strokeWidth={glass.rimShade.width}
        opacity={glass.rimShade.opacity}
        filter={useBlurFilter(glass.rimShade.std)}
    />
);

/**
 * 片上面嘅玻璃（另一個 SVG，疊喺 `<video>` 上面，唔收 pointer）：畫面四邊微彎嘅遮罩、暗角、玻璃邊暗影、
 * 左上柔光、跟弧度嘅反光線；全部用 SVG clipPath 剪成玻璃形狀（唔用 CSS clip-path: path()，Safari 唔支援）。
 * 開機／熄機只係縮放片（TvScreen），玻璃唔郁
 */
export const TvGlassOver = ({ tv }: { tv: TvLayout }) => (
    <g data-part="tv-glass-over" transform={glassFrame(tv)}>
        <clipPath id={TV_DEF.glassClip}>
            <path d={GLASS} />
        </clipPath>
        <g clipPath={tvRef(TV_DEF.glassClip)}>
            {glass.edgeMasks.map(({ d, fill }) => (
                <path key={d} d={d} fill={fill} />
            ))}
            <rect width={GLASS_W} height={GLASS_H} fill={tvRef(TV_DEF.vignette)} />
            <RimShade />
            <ellipse {...glass.spec} fill={tvRef(TV_DEF.spec)} />
            {glass.gleams.map((gleam) => (
                <Gleam key={gleam.d} {...gleam} />
            ))}
        </g>
    </g>
);
