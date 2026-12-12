import { TV_SKIN, type TvBodySkin } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { Blurred, Insets, ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { roundRect } from './tvShapes';

/* 設計稿第 25 版 tvSetReal()：機身同黑色面板（預覽 px，外面包咗 scale(k)）；HomeView 正方形機身同理（T-093f） */
interface SkinProps {
    skin: TvBodySkin;
}

const boxOf = ({ w, h }: TvBodySkin) => ({ x: 0, y: 0, w, h });

const Shell = ({ skin }: SkinProps) => (
    <rect data-part="tv-shell" {...roundRect(boxOf(skin), skin.corner)} />
);

/** 外殼：落影 → 底部厚度 → 拉絲暖銀 → 內光暗 → 外邊、兩條內線 */
const Casing = ({ skin }: SkinProps) => {
    const { shell } = skin;
    return (
        <>
            {shell.shadows.map((shadow) => (
                <ShadowOf key={shadow.std} shadow={shadow}>
                    <Shell skin={skin} />
                </ShadowOf>
            ))}
            {shell.thickness.map(({ dy, color }) => (
                <g key={dy} transform={`translate(0 ${dy})`} fill={color}>
                    <Shell skin={skin} />
                </g>
            ))}
            <g fill={tvRef(TV_DEF.shell)}>
                <Shell skin={skin} />
            </g>
            <g fill={tvRef(TV_DEF.shellBrush)}>
                <Shell skin={skin} />
            </g>
            <Insets specs={shell.insets}>
                <Shell skin={skin} />
            </Insets>
            <g fill="none" stroke={shell.edge.color} strokeWidth={shell.edge.width}>
                <Shell skin={skin} />
            </g>
            {shell.lines.map(({ inset, corner: rx, color, width }) => (
                <rect
                    key={inset}
                    {...roundRect(boxOf(skin), rx, inset)}
                    fill="none"
                    stroke={color}
                    strokeWidth={width}
                />
            ))}
        </>
    );
};

const FrontShape = ({ skin: { front } }: SkinProps) => (
    <rect {...roundRect(front.box, front.box.corner)} />
);

/** 黑色面板（深凹）：底下光邊 → 頂部暗邊（面板頂向上少少嘅暗位，唔係落影）→ 面板 → 四邊內陰影 */
const Front = ({ skin }: SkinProps) => {
    const { front } = skin;
    return (
        <g data-part="tv-front">
            {front.lips.map(({ dx, dy, color }) => (
                <g key={color} transform={`translate(${dx} ${dy})`} fill={color}>
                    <FrontShape skin={skin} />
                </g>
            ))}
            <g transform={`translate(0 ${front.topShade.dy})`}>
                <Blurred std={front.topShade.std} fill={front.topShade.color}>
                    <FrontShape skin={skin} />
                </Blurred>
            </g>
            <g
                fill={tvRef(TV_DEF.front)}
                stroke={front.edge.color}
                strokeWidth={ratio(front.edge.width)}
            >
                <FrontShape skin={skin} />
            </g>
            <Insets specs={front.insets}>
                <FrontShape skin={skin} />
            </Insets>
        </g>
    );
};

/**
 * 機身：橫向拉絲暖銀外殼（圓邊、底部厚度、落影落左下）+ 深凹黑色面板。
 * `skin`：手機 TV_SKIN（預設）；HomeView 正方形機身、四角貼實（SQUARE_TV_SKIN，T-093f）
 */
export const TvBody = ({ skin = TV_SKIN }: Partial<SkinProps>) => (
    <>
        <Casing skin={skin} />
        <Front skin={skin} />
    </>
);
