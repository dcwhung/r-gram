import { TV_SKIN } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { barrel } from './tvShapes';

/* 設計稿第 25 版 tvSetReal()「顯像管」：米色邊框（上下向外拱）→ 光邊 → 內斜面 → 玻璃底（預覽 px） */
const { bezel, glass } = TV_SKIN;
const BEZEL = barrel(bezel.shape);
const GLASS = barrel(glass.shape);
const BACK_AT = { x: ratio(glass.at.x - bezel.at.x), y: ratio(glass.at.y - bezel.at.y) };

const at = ({ x, y }: { x: number; y: number }) => `translate(${x} ${y})`;

/** 邊框同玻璃底；玻璃面（管面）喺 TvGlass、片上面嘅反光喺 TvGlassOver */
export const TvBezel = () => (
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
            d={GLASS}
            transform={at(BACK_AT)}
            fill={bezel.back.fill}
            stroke={bezel.back.stroke}
            strokeWidth={bezel.back.width}
        />
    </g>
);
