import type { TvLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { SIDE_TV_SKIN, sideSkinOf, type SideTvSkin } from '../../stage/layouts/skin/tvSide';
import { ratio } from '../svgNumber';
import { TvBezel } from './TvBezel';
import { Insets } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { roundRect } from './tvShapes';

/* 設計稿 tvSetRealSide()：機身同黑色面板（預覽 px，外面包咗 scale(k)）；冇落影、底部厚度、天線同腳 */
const { corner, shell, front } = SIDE_TV_SKIN;

/** 機身同黑色面板嘅框（高跟機身，T-167f） */
const boxesOf = ({ w, h }: SideTvSkin): Record<'shell' | 'front', Box> => ({
    shell: { x: 0, y: 0, w, h },
    front: { x: front.inset, y: front.inset, w: w - front.inset * 2, h: h - front.inset * 2 },
});

interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

const Shell = ({ box }: { box: Box }) => <rect {...roundRect(box, corner)} />;
const FrontShape = ({ box }: { box: Box }) => <rect {...roundRect(box, front.corner)} />;

/** 外殼：拉絲暖銀 → 內光暗 → 外邊、一條內線 */
const Casing = ({ box }: { box: Box }) => (
    <>
        <g fill={tvRef(TV_DEF.shell)}>
            <Shell box={box} />
        </g>
        <g fill={tvRef(TV_DEF.shellBrush)}>
            <Shell box={box} />
        </g>
        <Insets specs={shell.insets}>
            <Shell box={box} />
        </Insets>
        <g fill="none" stroke={shell.edge.color} strokeWidth={shell.edge.width}>
            <Shell box={box} />
        </g>
        <rect
            {...roundRect(box, corner - shell.line.cornerLess, shell.line.inset)}
            fill="none"
            stroke={shell.line.color}
            strokeWidth={shell.line.width}
        />
    </>
);

/** 黑色面板（成部機，四角跟機身）：面板 → 內陰影 */
const Front = ({ box }: { box: Box }) => (
    <g data-part="tv-front">
        <g fill={tvRef(TV_DEF.front)} stroke={front.edge.color} strokeWidth={front.edge.width}>
            <FrontShape box={box} />
        </g>
        <Insets specs={front.insets}>
            <FrontShape box={box} />
        </Insets>
    </g>
);

/**
 * Duo 打開・橫側板電視（CR-030 D220；W-150 用戶揀 B）嘅機身：拉絲暖銀外殼、成部機嘅深凹黑色面板、
 * 幼米色框（顯像管）。喺設計稿嘅預覽 px 畫，包一層 scale(k)；高跟機身（打開・橫 755、打開・直機蓋 773，T-167f）
 */
export const SideTvBody = ({ tv }: { tv: TvLayout }) => {
    const skin = sideSkinOf(tv);
    const boxes = boxesOf(skin);
    return (
        <g data-part="tv-side-body" transform={`scale(${ratio(tvSkinK(tv.w))})`}>
            <Casing box={boxes.shell} />
            <Front box={boxes.front} />
            <TvBezel bezel={skin.bezel} glass={skin.glass} />
        </g>
    );
};
