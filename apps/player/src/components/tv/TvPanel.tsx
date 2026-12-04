import type { TvView } from '../../app/tvView';
import type { StageLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { ratio } from '../svgNumber';
import type { TvHandlers } from './TvButtons';
import { Insets, ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { TvSeekKnob } from './TvSeekKnob';
import { roundRect } from './tvShapes';
import { TvVolumeKnob } from './TvVolumeKnob';

/* 設計稿第 25 版 tvSetReal()「控制面板」（預覽 px，原點 = 控制板左上） */
const { panel } = TV_PARTS;
const BOX = { x: 0, y: 0, w: panel.w, h: panel.h };
const { grille } = panel;
const SLOTS = Array.from(
    { length: Math.ceil(grille.span / grille.pitch) },
    (_, i) => grille.top + i * grille.pitch,
);

const PanelShape = () => <rect {...roundRect(BOX, panel.corner)} />;

/** 喇叭柵：黑坑 + 下面一條光線 */
const Grille = () =>
    SLOTS.map((y) => (
        <g key={y}>
            <rect x={grille.x} y={ratio(y)} width={grille.w} height={grille.slot} fill="#000" />
            <rect
                x={grille.x}
                y={ratio(y + grille.slot)}
                width={grille.w}
                height={grille.shine}
                fill="#fff"
                opacity={panel.grilleShineOpacity}
            />
        </g>
    ));

/** 控制板：落影 → 黑框、光邊 → 面 → 內光暗 → 喇叭柵 */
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
        <Grille />
    </>
);

interface TvPanelProps {
    layout: StageLayout;
    view: TvView;
    handlers: TvHandlers;
    /** 熄機期間鎖住 */
    locked: boolean;
}

/** 右邊控制板：喇叭柵 + 兩粒黑色刻度盤旋鈕（音量；快轉／倒轉，T-061）同下面嘅 icon */
export const TvPanel = ({ layout, view, handlers, locked }: TvPanelProps) => {
    const k = ratio(tvSkinK(layout.tv.w));
    return (
        <>
            <g
                data-part="tv-panel"
                transform={`scale(${k}) translate(${panel.at.x} ${panel.at.y})`}
            >
                <PanelFace />
            </g>
            <TvVolumeKnob layout={layout} view={view} handlers={handlers} locked={locked} />
            <TvSeekKnob layout={layout} view={view} handlers={handlers} locked={locked} />
        </>
    );
};
