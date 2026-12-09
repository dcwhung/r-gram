import { px } from '../svgNumber';
import { SPINDLE_SHAPE } from './spindleShape';
import { clamp01 } from '../../utils/math';

/** play 三角（以原點為中心）：左邊上下兩點，右邊一個尖 */
export const PlayGlyph = ({ size }: { size: number }) => {
    const { back, halfHeight, tip } = SPINDLE_SHAPE.play;
    const left = px(-size * back);
    const top = px(-size * halfHeight);
    const bottom = px(size * halfHeight);
    const d = `M${left} ${top}L${px(size * tip)} 0L${left} ${bottom}z`;
    return <path data-part="play" d={d} fill="#fff" />;
};

/** pause 兩條直條（闊、高）：左右兩條嘅 x 同圓角跟設計稿 spindle()、weightFace() */
export const PauseBars = ({ width, height }: { width: number; height: number }) => {
    const { pause } = SPINDLE_SHAPE;
    const bar = (x: number) => (
        <rect
            x={px(x)}
            y={px(-height / 2)}
            width={px(width)}
            height={px(height)}
            rx={px(width * pause.corner)}
            fill="#fff"
        />
    );
    return (
        <g data-part="pause">
            {bar(width * pause.leftX)}
            {bar(width * pause.rightX)}
        </g>
    );
};

/** 唱片夾上嘅 pause（× 唱片夾半徑） */
export const PauseGlyph = ({ r }: { r: number }) => (
    <PauseBars width={r * SPINDLE_SHAPE.pause.width} height={r * SPINDLE_SHAPE.pause.height} />
);

/** icon 底下壓暗嗰個圓（設計稿 spindle()：未揀歌、播緊、暫停都有），先睇得清 play / pause */
export const PlayBackdrop = ({ r }: { r: number }) => (
    <circle r={px(r * SPINDLE_SHAPE.ring.backdrop)} fill="#0b0b0c" opacity=".78" />
);

interface ProgressArcProps {
    /** 進度圈半徑、線粗 */
    r: number;
    width: number;
    progress: number;
    accent: string;
}

/** 進度嘅專輯色弧（由 12 點鐘開始，順時針）；超出 0–1 或者唔係數字就夾返 */
export const ProgressArc = ({ r, width, progress, accent }: ProgressArcProps) => {
    const circumference = 2 * Math.PI * r;
    const share = Number.isFinite(progress) ? clamp01(progress) : 0;
    return (
        <circle
            data-part="progress"
            r={px(r)}
            fill="none"
            stroke={accent}
            strokeWidth={width}
            strokeLinecap="round"
            strokeDasharray={`${px(circumference * share)} ${px(circumference)}`}
            transform={`rotate(${SPINDLE_SHAPE.ring.startDeg})`}
        />
    );
};

/** 唱片夾嘅進度圈：底圈 + 專輯色弧 */
export const ProgressRing = ({
    r,
    progress,
    accent,
}: {
    r: number;
    progress: number;
    accent: string;
}) => {
    const { ring } = SPINDLE_SHAPE;
    const ringRadius = r * ring.r;
    const width = px(Math.max(ring.minWidth, r * ring.width));
    return (
        <>
            <PlayBackdrop r={r} />
            <circle
                r={px(ringRadius)}
                fill="none"
                stroke="#fff"
                strokeOpacity=".22"
                strokeWidth={width}
            />
            <ProgressArc r={ringRadius} width={width} progress={progress} accent={accent} />
        </>
    );
};
