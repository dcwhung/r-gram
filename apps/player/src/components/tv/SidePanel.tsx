import type { TvView } from '../../app/tvView';
import type { StageLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { SIDE_TV_SKIN } from '../../stage/layouts/skin/tvSide';
import { ratio } from '../svgNumber';
import { SideGlyph } from './SideGlyph';
import type { TvHandlers } from './TvButtons';
import { InsetOf, Insets, ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { TvSeekKnob } from './TvSeekKnob';
import { roundRect } from './tvShapes';
import { TvVolumeKnob } from './TvVolumeKnob';

/* 設計稿 tvSidePanel()：右邊直板（預覽 px，原點 = 直板左上） */
const { panel } = SIDE_TV_SKIN;
const BOX = { x: 0, y: 0, w: panel.w, h: panel.h };
const { plate, grille } = panel;

const PanelShape = () => <rect {...roundRect(BOX, panel.corner)} />;

/** 旋鈕墊嘅深色凹板：底色 → 內陰影 → 光邊 */
const Plate = () => {
    const box = { x: plate.x, y: plate.y, width: plate.w, height: plate.h, rx: plate.r };
    return (
        <>
            <rect {...box} fill={plate.fill} />
            <InsetOf spec={plate.inset}>
                <rect {...box} />
            </InsetOf>
            <rect
                {...box}
                fill="none"
                stroke={plate.stroke.color}
                strokeWidth={plate.stroke.width}
            />
        </>
    );
};

/** 喇叭柵：黑坑 + 下面一條光線 */
const Grille = () =>
    grille.slots.map((y) => (
        <g key={y}>
            <rect x={grille.x} y={ratio(y)} width={grille.w} height={grille.slot} fill="#000" />
            <rect
                x={grille.x}
                y={ratio(y + grille.slot)}
                width={grille.w}
                height={grille.shine}
                fill="#fff"
                opacity={grille.shineOpacity}
            />
        </g>
    ));

/** 直板：落影 → 黑框、光邊 → 面 → 內光暗 → 旋鈕凹板 → 喇叭柵 */
const PanelFace = () => (
    <>
        <ShadowOf shadow={panel.shadow}>
            <PanelShape />
        </ShadowOf>
        {panel.frames.map(({ grow, corner, color }) => (
            <rect key={grow} {...roundRect(BOX, corner, -grow)} fill={color} />
        ))}
        <g fill={tvRef(TV_DEF.panel)}>
            <PanelShape />
        </g>
        <Insets specs={panel.insets}>
            <PanelShape />
        </Insets>
        <Plate />
        <Grille />
    </>
);

interface SidePanelProps {
    layout: StageLayout;
    view: TvView;
    handlers: TvHandlers;
    locked: boolean;
}

/**
 * Duo 打開・橫側板電視右邊嘅直板（CR-030 D220）：上面深色凹板兩粒旋鈕上下疊（音量、快轉／倒轉；icon 喺右邊），
 * 中間喇叭柵；▶ ❚❚ ■ 喺最底（TvButtons，冇底色）
 */
export const SidePanel = (props: SidePanelProps) => {
    const k = ratio(tvSkinK(props.layout.tv.w));
    return (
        <>
            <g
                data-part="tv-side-panel"
                transform={`scale(${k}) translate(${panel.at.x} ${panel.at.y})`}
            >
                <PanelFace />
            </g>
            <TvVolumeKnob {...props} Glyph={SideGlyph} />
            <TvSeekKnob {...props} Glyph={SideGlyph} />
        </>
    );
};
