import { DEF, ref } from '../metal/defIds';
import { px } from '../svgNumber';
import { sectorPath } from './sectorPath';
import { opacityOf, VINYL_SHAPE } from './vinylShape';

const lerp = (from: number, to: number, k: number) => from + (to - from) * k;

interface GroovesProps {
    /** 碟半徑 */
    r: number;
    /** 坑紋由幾多去到幾多（× r） */
    range: readonly [number, number];
    /** 深淺（圖案黑膠淡啲） */
    strength?: number;
}

/**
 * 黑膠坑紋（設計稿 grooves()）：一明一暗嘅幼圈，加幾條「歌與歌之間」嘅光滑闊圈。圓形對稱，唔使跟碟轉
 */
export const Grooves = ({ r, range: [from, to], strength = 1 }: GroovesProps) => {
    const { rings, gaps } = VINYL_SHAPE;
    return (
        <g data-part="grooves" fill="none">
            {Array.from({ length: rings.count + 1 }, (_, i) => {
                const light = i % 2 === 0;
                return (
                    <circle
                        key={i}
                        r={px(r * lerp(from, to, i / rings.count))}
                        stroke={light ? '#fff' : '#000'}
                        strokeOpacity={opacityOf((light ? rings.light : rings.dark) * strength)}
                        strokeWidth={px(r * rings.width)}
                    />
                );
            })}
            {gaps.at.map((k) => (
                <circle
                    key={`gap-${k}`}
                    r={px(r * lerp(from, to, k))}
                    stroke="#fff"
                    strokeOpacity={opacityOf(gaps.opacity * strength)}
                    strokeWidth={px(r * gaps.width)}
                />
            ))}
        </g>
    );
};

/** 黑膠反光（設計稿 vinylSheen()）：左上同右下各一條光，固定唔轉（光源喺左上）；由 from（× r）照到碟邊 */
export const VinylSheen = ({
    r,
    from,
    strength = 1,
}: Omit<GroovesProps, 'range'> & { from: number }) => {
    const { bands, opacity, thinFrom, thinBoost } = VINYL_SHAPE.sheen;
    return (
        <g data-part="sheen" filter={ref(DEF.sheenBlur)}>
            {bands.map(({ deg, half }, i) => (
                <path
                    key={deg}
                    d={sectorPath(r * from, r, deg - half, deg + half)}
                    fill="#fff"
                    opacity={opacityOf(opacity * strength * (i < thinFrom ? 1 : thinBoost))}
                />
            ))}
        </g>
    );
};

/** 碟孔邊（設計稿 holeEdge()）：一圈暗線，外面再一圈光邊，似壓出嚟嘅孔 */
export const HoleEdge = ({ hole }: { hole: number }) => {
    const { width, opacity, glowGap, glowOpacity } = VINYL_SHAPE.hole;
    return (
        <g data-part="hole-edge" fill="none" strokeWidth={width}>
            <circle r={px(hole)} stroke="#000" strokeOpacity={opacity} />
            <circle r={px(hole + glowGap)} stroke="#fff" strokeOpacity={glowOpacity} />
        </g>
    );
};
