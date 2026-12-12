import { tvSkinK } from '../../stage/layouts/skin/tv';
import { SIDE_TV_SKIN } from '../../stage/layouts/skin/tvSide';
import { SQUARE_TV_SKIN } from '../../stage/layouts/skin/tvSquare';
import { ratio } from '../svgNumber';
import type { TvGlyphProps } from './TvGlyph';

/* 設計稿 TV_ICONS（12 × 12 格，預覽 px）：喇叭、◀◀ ▶▶；icon 喺旋鈕右邊（tvSidePanel、HomeView tvControlPlate） */
const SPEAKER = 'M1 4.2H3.2L6.4 1.6V10.4L3.2 7.8H1z';
const WAVES = 'M8.4 4.1Q9.6 6 8.4 7.9M10.2 2.6Q12.6 6 10.2 9.4';
/** 靜音：聲波換做一個交叉（設計稿冇畫靜音；同手機一樣嘅做法，T-061、S-875） */
const CROSS = 'M8.4 3.8L12 8.2M12 3.8L8.4 8.2';
const SEEK =
    'M4.4 .6V7.4L.4 4zM8.8 .6V7.4L4.8 4zM11.2 .6 15.2 4 11.2 7.4zM15.6 .6 19.6 4 15.6 7.4z';
const LINE_WIDTH = 1.1;

/** icon 喺旋鈕右邊 dx、向上 dy（預覽 px）、縮 scale、顏色 */
interface KnobIconSpec {
    dx: number;
    dy: { volume: number; seek: number };
    scale: number;
    color: string;
}

/** 喇叭後面：聲波或者交叉（綫，唔填色） */
const Waves = ({ d, color }: { d: string; color: string }) => (
    <path d={d} fill="none" stroke={color} strokeWidth={LINE_WIDTH} strokeLinecap="round" />
);

/** 旋鈕右邊嘅 icon：喺旋鈕中心右邊 dx、向上 dy（× k），縮 icon.scale */
const PanelGlyph = ({ tv, x, y, kind, icon }: TvGlyphProps & { icon: KnobIconSpec }) => {
    const k = tvSkinK(tv.w);
    const up = kind === 'seek' ? icon.dy.seek : icon.dy.volume;
    return (
        <g
            data-part={kind === 'seek' ? 'tv-seek-glyph' : 'tv-volume-glyph'}
            data-muted={kind === 'muted' || undefined}
            transform={`translate(${ratio(x + icon.dx * k)} ${ratio(y - up * icon.scale * k)}) scale(${ratio(icon.scale * k)})`}
            fill={icon.color}
            aria-hidden="true"
        >
            {kind === 'seek' ? <path d={SEEK} /> : <path d={SPEAKER} />}
            {kind === 'volume' && <Waves d={WAVES} color={icon.color} />}
            {kind === 'muted' && <Waves d={CROSS} color={icon.color} />}
        </g>
    );
};

/** Duo 打開・橫側板電視旋鈕嘅 icon（直板入面，縮 0.85） */
export const SideGlyph = (props: TvGlyphProps) => (
    <PanelGlyph {...props} icon={SIDE_TV_SKIN.knobIcon} />
);

/** HomeView 正面控制板款電視旋鈕嘅 icon（凹板入面，唔縮；T-093f） */
export const SquareGlyph = (props: TvGlyphProps) => (
    <PanelGlyph {...props} icon={SQUARE_TV_SKIN.knobIcon} />
);
