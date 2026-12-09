import { PAPER } from '../metal/paper';
import { SvgDefs } from '../metal/SvgDefs';
import { Screws } from '../metal/Screws';
import { StageGrain } from '../textures/StageGrain';
import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';
import { RotateMachine, type RotateMachineProps } from './RotateMachine';

const PAPER_ID = 'rotate-paper';
const PAPER_VERTICAL_STRETCH = 2.1;

/** 紙底（同主畫面同一套色標；橫向屏幕比較扁，縱向拉長令光暈夠高） */
const Paper = () => (
    <radialGradient
        id={PAPER_ID}
        cx={PAPER.at.x}
        cy={PAPER.at.y}
        r="1"
        gradientTransform={`translate(${PAPER.at.x} ${PAPER.at.y}) scale(${PAPER.size.x} ${PAPER.size.y * PAPER_VERTICAL_STRETCH}) translate(${-PAPER.at.x} ${-PAPER.at.y})`}
    >
        {PAPER.stops.map(([colour, offset]) => (
            <stop key={offset} offset={offset} stopColor={colour} />
        ))}
    </radialGradient>
);

/** 三粒螺絲：左上、右上、右下（左下俾碟）；大細同離邊跟主畫面 */
const RotateScrews = ({ width, height }: { width: number; height: number }) => {
    const { inset, scale } = L.screws;
    const points = [
        [inset, inset],
        [width - inset, inset],
        [width - inset, height - inset],
    ] as const;
    return points.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${scale})`}>
            <Screws points={[{ x: 0, y: 0 }]} />
        </g>
    ));
};

/**
 * 橫向提示頁嘅畫布：用成個畫面做畫布，所以碟可以伸出設計畫面、貼住左邊同下邊；
 * 唱片機錨喺畫面左下，只按 scale 縮。純裝飾，讀屏唔讀
 */
interface RotateSvgProps extends RotateMachineProps {
    width: number;
    height: number;
    /** 設計畫面縮放（機錨喺左下，按呢個縮） */
    scale: number;
}

export const RotateSvg = ({ width, height, scale, ...machine }: RotateSvgProps) => (
    <svg
        className="rotate-notice__svg"
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
    >
        <SvgDefs />
        <defs>
            <Paper />
        </defs>
        <rect width={width} height={height} fill={`url(#${PAPER_ID})`} />
        <StageGrain y={0} height={height} />
        <g transform={`translate(0 ${height - L.frame.height * scale}) scale(${scale})`}>
            <RotateMachine {...machine} />
        </g>
        <RotateScrews width={width} height={height} />
    </svg>
);
