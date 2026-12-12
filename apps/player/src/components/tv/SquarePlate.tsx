import type { TvView } from '../../app/tvView';
import type { StageLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { SQUARE_TV_SKIN } from '../../stage/layouts/skin/tvSquare';
import { ratio } from '../svgNumber';
import { SquareGlyph } from './SideGlyph';
import type { TvHandlers } from './TvButtons';
import { Insets, ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';
import { TvSeekKnob } from './TvSeekKnob';
import { roundRect } from './tvShapes';
import { TvVolumeKnob } from './TvVolumeKnob';

/* 設計稿 home-view tvControlPlate()：第三行深色凹板（預覽 px，機身座標） */
const { plate, grille } = SQUARE_TV_SKIN;
const BOX = plate.box;

const PlateShape = () => <rect {...roundRect(BOX, BOX.r)} />;

/** 喇叭柵：直坑（黑）+ 右邊一條光線 */
const Grille = () =>
    grille.xs.map((x) => (
        <g key={x} data-part="tv-grille-slat">
            <rect x={ratio(x)} y={grille.y} width={grille.slat} height={grille.h} fill="#000" />
            <rect
                x={ratio(x + grille.slat)}
                y={grille.y}
                width={grille.shine}
                height={grille.h}
                fill="#fff"
                opacity={grille.shineOpacity}
            />
        </g>
    ));

/** 凹板：落影 → 黑框、光邊 → 面（同手機旋鈕板一樣嘅材質）→ 內光暗 → 喇叭柵 */
const PlateFace = () => (
    <>
        <ShadowOf shadow={plate.shadow}>
            <PlateShape />
        </ShadowOf>
        {plate.frames.map(({ grow, corner, color }) => (
            <rect key={grow} {...roundRect(BOX, corner, -grow)} fill={color} />
        ))}
        <g fill={tvRef(TV_DEF.panel)}>
            <PlateShape />
        </g>
        <Insets specs={plate.insets}>
            <PlateShape />
        </Insets>
        <Grille />
    </>
);

interface SquarePlateProps {
    layout: StageLayout;
    view: TvView;
    handlers: TvHandlers;
    locked: boolean;
}

/**
 * HomeView 正面控制板款電視下面嘅深色凹板（CR-031 D229）：由左至右音量旋鈕、快轉／倒轉旋鈕（縮 0.8；icon 喺右邊）、
 * 喇叭柵；▶ ❚❚ ■ 喺板右邊（TvButtons）
 */
export const SquarePlate = (props: SquarePlateProps) => (
    <>
        <g data-part="tv-square-plate" transform={`scale(${ratio(tvSkinK(props.layout.tv.w))})`}>
            <PlateFace />
        </g>
        <TvVolumeKnob {...props} Glyph={SquareGlyph} />
        <TvSeekKnob {...props} Glyph={SquareGlyph} />
    </>
);
