import type { TvLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { SIDE_TV_SKIN } from '../../stage/layouts/skin/tvSide';
import { ratio } from '../svgNumber';
import { TvBezel } from './TvBezel';
import { Insets } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { roundRect } from './tvShapes';

/* 設計稿 tvSetRealSide()：機身同黑色面板（預覽 px，外面包咗 scale(k)）；冇落影、底部厚度、天線同腳 */
const { w, h, corner, shell, front, bezel, glass } = SIDE_TV_SKIN;
const SHELL_BOX = { x: 0, y: 0, w, h };
const FRONT_BOX = {
    x: front.inset,
    y: front.inset,
    w: w - front.inset * 2,
    h: h - front.inset * 2,
};

const Shell = () => <rect {...roundRect(SHELL_BOX, corner)} />;
const FrontShape = () => <rect {...roundRect(FRONT_BOX, front.corner)} />;

/** 外殼：拉絲暖銀 → 內光暗 → 外邊、一條內線 */
const Casing = () => (
    <>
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
        <rect
            {...roundRect(SHELL_BOX, corner - shell.line.cornerLess, shell.line.inset)}
            fill="none"
            stroke={shell.line.color}
            strokeWidth={shell.line.width}
        />
    </>
);

/** 黑色面板（成部機，四角跟機身）：面板 → 內陰影 */
const Front = () => (
    <g data-part="tv-front">
        <g fill={tvRef(TV_DEF.front)} stroke={front.edge.color} strokeWidth={front.edge.width}>
            <FrontShape />
        </g>
        <Insets specs={front.insets}>
            <FrontShape />
        </Insets>
    </g>
);

/**
 * Duo 打開・橫側板電視（CR-030 D220；W-150 用戶揀 B）嘅機身：拉絲暖銀外殼、成部機嘅深凹黑色面板、
 * 幼米色框（顯像管）。喺設計稿嘅預覽 px 畫，包一層 scale(k)
 */
export const SideTvBody = ({ tv }: { tv: TvLayout }) => (
    <g data-part="tv-side-body" transform={`scale(${ratio(tvSkinK(tv.w))})`}>
        <Casing />
        <Front />
        <TvBezel bezel={bezel} glass={glass} />
    </g>
);
