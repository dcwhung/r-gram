import { TV_SKIN } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { Blurred, Insets, ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { roundRect } from './tvShapes';

/* 設計稿第 25 版 tvSetReal()：機身同黑色面板（預覽 px，外面包咗 scale(k)） */
const { w, h, corner, shell, front } = TV_SKIN;
const SHELL_BOX = { x: 0, y: 0, w, h };

const Shell = () => <rect data-part="tv-shell" {...roundRect(SHELL_BOX, corner)} />;

/** 外殼：落影 → 底部厚度 → 拉絲暖銀 → 內光暗 → 外邊、兩條內線 */
const Casing = () => (
    <>
        {shell.shadows.map((shadow) => (
            <ShadowOf key={shadow.std} shadow={shadow}>
                <Shell />
            </ShadowOf>
        ))}
        {shell.thickness.map(({ dy, color }) => (
            <g key={dy} transform={`translate(0 ${dy})`} fill={color}>
                <Shell />
            </g>
        ))}
        <g fill={tvRef(TV_DEF.shell)}>
            <Shell />
        </g>
        <g fill={tvRef(TV_DEF.shellBrush)}>
            <Shell />
        </g>
        <Insets specs={shell.insets}>
            <Shell />
        </Insets>
        <g fill="none" stroke={shell.edge.color} strokeWidth={shell.edge.width}>
            <Shell />
        </g>
        {shell.lines.map(({ inset, corner: rx, color, width }) => (
            <rect
                key={inset}
                {...roundRect(SHELL_BOX, rx, inset)}
                fill="none"
                stroke={color}
                strokeWidth={width}
            />
        ))}
    </>
);

const FrontShape = () => <rect {...roundRect(front.box, front.box.corner)} />;

/** 黑色面板（深凹）：底下光邊 → 頂部暗邊（面板頂向上少少嘅暗位，唔係落影）→ 面板 → 四邊內陰影 */
const Front = () => (
    <g data-part="tv-front">
        {front.lips.map(({ dx, dy, color }) => (
            <g key={color} transform={`translate(${dx} ${dy})`} fill={color}>
                <FrontShape />
            </g>
        ))}
        <g transform={`translate(0 ${front.topShade.dy})`}>
            <Blurred std={front.topShade.std} fill={front.topShade.color}>
                <FrontShape />
            </Blurred>
        </g>
        <g
            fill={tvRef(TV_DEF.front)}
            stroke={front.edge.color}
            strokeWidth={ratio(front.edge.width)}
        >
            <FrontShape />
        </g>
        <Insets specs={front.insets}>
            <FrontShape />
        </Insets>
    </g>
);

/** 機身：橫向拉絲暖銀外殼（圓邊、底部厚度、落影落左下）+ 深凹黑色面板 */
export const TvBody = () => (
    <>
        <Casing />
        <Front />
    </>
);
