import { polar } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { ringPath } from '../disc/ringPath';
import { px } from '../svgNumber';
import { DIAL_SHAPE } from './dialShape';

const ORIGIN = { x: 0, y: 0 };
const { mark, rim } = DIAL_SHAPE;

interface PlateProps {
    layout: StageLayout;
    open: boolean;
    accent: string;
    /** 揀中嗰格嘅角度；♥ 嗰格冇專輯色弧 = null */
    markDeg: number | null;
}

/** 揀中嗰格嘅專輯色弧 */
const Mark = ({ layout, deg, accent }: { layout: StageLayout; deg: number; accent: string }) => {
    const radius = layout.dial.outer - mark.inset;
    const from = polar(ORIGIN, radius, deg - mark.halfDeg);
    const to = polar(ORIGIN, radius, deg + mark.halfDeg);
    const d = `M${px(from.x)} ${px(from.y)}A${radius} ${radius} 0 0 1 ${px(to.x)} ${px(to.y)}`;
    return (
        <path
            data-part="dial-mark"
            d={d}
            fill="none"
            stroke={accent}
            strokeWidth={mark.width}
            strokeLinecap="round"
        />
    );
};

/** 字母盤底盤（設計稿 dialRing() 嘅 plate）：半透明（見到下面嘅轉盤同碟）+ 揀中格嘅專輯色弧 */
export const DialPlate = ({ layout, open, accent, markDeg }: PlateProps) => {
    const { dial } = layout;
    const style = { transform: `scale(${open ? 1 : dial.plateFrom})`, opacity: open ? 1 : 0 };
    return (
        <g data-part="dial-plate" className="dial-plate" data-open={open} style={style}>
            <path
                className="dial-plate-face"
                fillRule="evenodd"
                d={ringPath(dial.outer, dial.inner)}
                strokeWidth={DIAL_SHAPE.plateEdge}
            />
            {[dial.outer + rim.gap, dial.inner - rim.gap].map((r) => (
                <circle
                    key={r}
                    className="dial-plate-rim"
                    r={r}
                    fill="none"
                    strokeWidth={rim.width}
                />
            ))}
            {markDeg !== null && <Mark layout={layout} deg={markDeg} accent={accent} />}
        </g>
    );
};
