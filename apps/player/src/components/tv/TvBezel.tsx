import { type BarrelSpec, TV_SKIN, type TvShadow } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { barrel } from './tvShapes';

/* 設計稿第 25 版 tvSetReal()「顯像管」：米色邊框（上下向外拱）→ 光邊 → 內斜面 → 玻璃底（預覽 px） */
interface Point {
    x: number;
    y: number;
}

/** 邊框嘅外觀（手機 TV_SKIN.bezel；Duo 打開・橫側板電視 SIDE_TV_SKIN.bezel） */
export interface BezelSkin {
    at: Point;
    shape: BarrelSpec;
    shadow: TvShadow;
    stroke: { color: string; width: number };
    edge: { shape: BarrelSpec; at: Point; width: number };
    lip: {
        shape: BarrelSpec;
        at: Point;
        stroke: { color: string; opacity: number; width: number };
    };
    back: { fill: string; stroke: string; width: number };
}

interface TvBezelProps {
    bezel?: BezelSkin;
    /** 玻璃（玻璃底跟佢嘅形狀同位置） */
    glass?: { at: Point; shape: BarrelSpec };
}

const at = ({ x, y }: { x: number; y: number }) => `translate(${x} ${y})`;

/** 邊框同玻璃底；玻璃面（管面）喺 TvGlass、片上面嘅反光喺 TvGlassOver */
export const TvBezel = ({ bezel = TV_SKIN.bezel, glass = TV_SKIN.glass }: TvBezelProps) => {
    const BEZEL = barrel(bezel.shape);
    const BACK_AT = { x: ratio(glass.at.x - bezel.at.x), y: ratio(glass.at.y - bezel.at.y) };
    return (
        <g data-part="tv-bezel" transform={at(bezel.at)}>
            <ShadowOf shadow={bezel.shadow}>
                <path d={BEZEL} />
            </ShadowOf>
            <path
                d={BEZEL}
                fill={tvRef(TV_DEF.bezel)}
                stroke={bezel.stroke.color}
                strokeWidth={bezel.stroke.width}
            />
            <path
                d={barrel(bezel.edge.shape)}
                transform={at(bezel.edge.at)}
                fill="none"
                stroke={tvRef(TV_DEF.bezelEdge)}
                strokeWidth={bezel.edge.width}
            />
            <path
                d={barrel(bezel.lip.shape)}
                transform={at(bezel.lip.at)}
                fill={tvRef(TV_DEF.lip)}
                stroke={bezel.lip.stroke.color}
                strokeOpacity={bezel.lip.stroke.opacity}
                strokeWidth={bezel.lip.stroke.width}
            />
            <path
                d={barrel(glass.shape)}
                transform={at(BACK_AT)}
                fill={bezel.back.fill}
                stroke={bezel.back.stroke}
                strokeWidth={bezel.back.width}
            />
        </g>
    );
};
