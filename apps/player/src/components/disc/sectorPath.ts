import { polar } from '../../stage/geometry';
import { px } from '../svgNumber';

const ORIGIN = { x: 0, y: 0 };

/** 圓環扇形（以原點為中心；設計稿 sector()）：由 inner 到 outer、由 fromDeg 順時針到 toDeg。反光用 */
export const sectorPath = (inner: number, outer: number, fromDeg: number, toDeg: number) => {
    const [a, b, c, d] = [
        polar(ORIGIN, inner, fromDeg),
        polar(ORIGIN, outer, fromDeg),
        polar(ORIGIN, outer, toDeg),
        polar(ORIGIN, inner, toDeg),
    ];
    const at = ({ x, y }: { x: number; y: number }) => `${px(x)} ${px(y)}`;
    return (
        `M${at(a)}L${at(b)}A${px(outer)} ${px(outer)} 0 0 1 ${at(c)}` +
        `L${at(d)}A${px(inner)} ${px(inner)} 0 0 0 ${at(a)}z`
    );
};
