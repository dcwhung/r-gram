import { MINI_ICON, type MiniIcon } from '../../app/miniView';
import type { MiniIconLayout } from '../../stage/layouts';
import { px } from '../svgNumber';

interface MiniStateIconProps {
    icon: MiniIcon;
    shape: MiniIconLayout;
    /** icon 嘅右邊（字嘅左邊再隔 gap）同中心高度 */
    right: number;
    centreY: number;
    colour: string;
}

type GlyphProps = Omit<MiniStateIconProps, 'icon' | 'colour'>;

/** ▶：左邊上下兩點，右邊一個尖喺中心高度 */
const PlayGlyph = ({ shape, right, centreY }: GlyphProps) => {
    const left = px(right - shape.size * shape.play);
    const half = shape.size / 2;
    return (
        <path
            d={`M${left} ${px(centreY - half)}L${px(right)} ${px(centreY)}L${left} ${px(centreY + half)}z`}
        />
    );
};

/** 一條直條或者方塊（左上角、闊、高） */
const Block = ({
    x,
    y,
    width,
    height,
    corner,
}: Record<'x' | 'y' | 'width' | 'height' | 'corner', number>) => (
    <rect x={px(x)} y={px(y)} width={px(width)} height={px(height)} rx={corner} />
);

/** ❚❚：右邊嗰條先畫（設計稿次序），左邊嗰條再隔 barGap */
const PauseGlyph = ({ shape, right, centreY }: GlyphProps) => {
    const width = shape.size * shape.bar;
    const top = centreY - shape.size / 2;
    const bar = { y: top, width, height: shape.size, corner: shape.corner };
    return (
        <>
            <Block x={right - width} {...bar} />
            <Block x={right - width * 2 - shape.size * shape.barGap} {...bar} />
        </>
    );
};

/** ■：邊長 size × stop，中心喺 centreY */
const StopGlyph = ({ shape, right, centreY }: GlyphProps) => {
    const side = shape.size * shape.stop;
    return (
        <Block
            x={right - side}
            y={centreY - side / 2}
            width={side}
            height={side}
            corner={shape.corner}
        />
    );
};

const GLYPHS = {
    [MINI_ICON.PLAYING]: PlayGlyph,
    [MINI_ICON.PAUSED]: PauseGlyph,
    [MINI_ICON.ENDED]: StopGlyph,
} as const;

/**
 * 細唱片機「播放中」／「已暫停」／「已播完」前面嘅細 icon（T-124；Functional Spec D139；設計稿第 22 版補一
 * miniStateIcon()）：同左上音量條同色。純裝飾：讀屏唔讀，掣嘅名已經講咗狀態
 */
export const MiniStateIcon = ({ icon, colour, ...glyph }: MiniStateIconProps) => {
    const Glyph = GLYPHS[icon];
    return (
        <g data-part="mini-icon" data-icon={icon} fill={colour} aria-hidden="true">
            <Glyph {...glyph} />
        </g>
    );
};
