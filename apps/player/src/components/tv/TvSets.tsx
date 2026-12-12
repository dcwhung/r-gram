import type { ComponentType } from 'react';
import type { TvView } from '../../app/tvView';
import type { StageLayout } from '../../stage/layouts';
import { sideSkinOf } from '../../stage/layouts/skin/tvSide';
import { SQUARE_TV_SKIN } from '../../stage/layouts/skin/tvSquare';
import type { TextMeasure } from '../../utils/textMeasure';
import { SidePanel } from './SidePanel';
import { SideScreenInfo } from './SideScreenInfo';
import { SideTvBody } from './SideTvBody';
import { SquarePlate } from './SquarePlate';
import { TvButtons, type TvHandlers } from './TvButtons';
import { TvGlass, TvGlassOver } from './TvGlass';
import { TvPanel } from './TvPanel';
import { TvShell, type TvShellLook } from './TvShell';
import { TvStrip } from './TvStrip';

export interface TvSetProps {
    layout: StageLayout;
    view: TvView;
    handlers: TvHandlers;
    /** 熄機期間鎖住 */
    locked: boolean;
    measure: TextMeasure;
}

/** 一款電視嘅零件：機身（片下面）同片上面嘅玻璃 */
export interface TvSet {
    Body: ComponentType<TvSetProps>;
    Over: ComponentType<TvSetProps>;
}

/** 手機（設計稿 tvSet()）：機殼連天線同腳、右邊控制板、機身下面嗰條、▶ ❚❚ ■ */
const PHONE_SET: TvSet = {
    Body: ({ layout, view, handlers, locked, measure }) => (
        <>
            <TvShell tv={layout.tv} />
            <TvGlass tv={layout.tv} />
            <TvPanel layout={layout} view={view} handlers={handlers} locked={locked} />
            <TvStrip tv={layout.tv} view={view} measure={measure} />
            <TvButtons layout={layout} view={view} handlers={handlers} locked={locked} />
        </>
    ),
    Over: ({ layout }) => <TvGlassOver tv={layout.tv} />,
};

/**
 * Duo 側板電視（設計稿 tvSetRealSide()；打開・橫 755、打開・直機蓋 773，外觀跟機身高，T-167f）：機身、
 * 右邊直板（旋鈕、喇叭柵、掣）；MV 資訊喺玻璃入面
 */
const SIDE_SET: TvSet = {
    Body: ({ layout, view, handlers, locked }) => (
        <>
            <SideTvBody tv={layout.tv} />
            <TvGlass tv={layout.tv} glass={sideSkinOf(layout.tv).glass} />
            <SidePanel layout={layout} view={view} handlers={handlers} locked={locked} />
            <TvButtons layout={layout} view={view} handlers={handlers} locked={locked} />
        </>
    ),
    Over: ({ layout, view, measure }) => (
        <TvGlassOver tv={layout.tv} glass={sideSkinOf(layout.tv).glass}>
            <SideScreenInfo tv={layout.tv} view={view} measure={measure} />
        </TvGlassOver>
    ),
};

/** HomeView 機殼（設計稿 HV_TV_BODY.bare）：正方形機身、四角貼實，冇貼地影、天線、腳；顯像管闊到成個面板 */
const SQUARE_LOOK: TvShellLook = {
    body: SQUARE_TV_SKIN,
    bezel: SQUARE_TV_SKIN.bezel,
    glass: SQUARE_TV_SKIN.glass,
    bare: true,
};

/**
 * HomeView 正面控制板款（CR-031 D229；設計稿 home-view tvSetReal()、tvControlPlate()）：機殼、進度線同 MV 一行
 *（冇凹刻虛線）、下面深色凹板（旋鈕、喇叭柵）、▶ ❚❚ ■
 */
const SQUARE_SET: TvSet = {
    Body: ({ layout, view, handlers, locked, measure }) => (
        <>
            <TvShell tv={layout.tv} look={SQUARE_LOOK} />
            <TvGlass tv={layout.tv} glass={SQUARE_TV_SKIN.glass} />
            <TvStrip tv={layout.tv} view={view} measure={measure} dashes={false} />
            <SquarePlate layout={layout} view={view} handlers={handlers} locked={locked} />
            <TvButtons layout={layout} view={view} handlers={handlers} locked={locked} />
        </>
    ),
    Over: ({ layout }) => <TvGlassOver tv={layout.tv} glass={SQUARE_TV_SKIN.glass} />,
};

export type TvVariant = 'phone' | 'side' | 'square';

export const TV_SETS: Readonly<Record<TvVariant, TvSet>> = {
    phone: PHONE_SET,
    side: SIDE_SET,
    square: SQUARE_SET,
};
