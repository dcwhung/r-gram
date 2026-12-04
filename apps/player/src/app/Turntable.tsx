import { type RefObject, useState } from 'react';
import { createLiveTurn } from '../components/disc-stack/liveTurn';
import { useHubLayer } from '../components/disc-stack/useHubLayer';
import { HeldScrim } from '../components/held-tracks/HeldScrim';
import { Screws } from '../components/metal/Screws';
import { MachineGhost } from '../components/mini-turntable/MachineGhost';
import { NO_SWAP, SWAP_PHASE, type SwapState } from '../components/mini-turntable/useMachineSwap';
import { useArmLeadIn } from '../components/tonearm/useArmLeadIn';
import { useSwapInstant } from '../components/tonearm/useSwapInstant';
import { DESIGN_HEIGHT } from '../stage/fitStage';
import type { Point, StageLayout } from '../stage/layouts';
import { DialControls, type DialHandlers } from './DialControls';
import type { HomeView } from './homeView';
import { MachineChrome } from './MachineChrome';
import { type SkipHandlers, useTurntableSkip } from './SkipLayer';
import { TurntableDeck } from './TurntableHub';
import type { TextMeasure } from '../utils/textMeasure';

export interface HomeHandlers extends DialHandlers, SkipHandlers {
    /** 㩒唱片夾：播第一首（未揀歌）｜播框入面嗰首（歌單）｜暫停 / 繼續 */
    onSpindle: () => void;
    onBooklet: () => void;
    onMv: () => void;
    onMode: () => void;
    /** 㩒歌單嘅暗位（或者 Esc）收返 */
    onCloseList: () => void;
    /** 主頁㩒碟面：打開弧線歌單（T-037） */
    onOpenList: () => void;
    /** 歌單捲到停低：框入面換咗另一首 */
    onFocusListTrack: (trackId: string) => void;
    /** 歌單入面 Enter／Space：播框入面嗰首（行唔㩒得，W-051；唱片夾經 onSpindle） */
    onPlayListTrack: (trackId: string) => void;
    /** 㩒右上角細唱片機：放低拎住嘅碟，返去載入嘅碟（T-048） */
    onReturnToLoaded: () => void;
    /** 㩒左上歌名後面嘅心形：收藏／取消收藏播緊嘅歌（T-070） */
    onFavourite: () => void;
}

/** 螺絲分兩組：上半嘅貼頂，下半嘅（左下）跟唱片機貼底（FR-039） */
export const isLowerHalf = ({ y }: Point) => y > DESIGN_HEIGHT / 2;

export interface TurntableProps {
    layout: StageLayout;
    view: HomeView;
    handlers: HomeHandlers;
    /** 唱片夾（`useSpindleFocus`）：收返歌單（S-074）之後 focus 交返佢 */
    spindleRef: RefObject<SVGGElement | null>;
    /** 碟面（`useListOpener`）：由碟面打開嘅歌單收返之後 focus 交返佢（T-037） */
    faceRef: RefObject<SVGPathElement | null>;
    /** 歌單欄收緊起（D127）：淺色層同欄一齊淡走（W-077；設計稿 `showsColumn && !panelCollapse`） */
    collapsing?: boolean;
    /** 大唱片機 ↔ 細唱片機嘅過場（T-127） */
    swap?: SwapState;
    /** 量文字闊度（撥嘅預覽截短歌名，T-140） */
    measure: TextMeasure;
}

/**
 * 唱片機（貼底組，FR-039；設計稿第 18 版 scene()）：左下螺絲 → 轉盤 → 碟（唱片夾緊接喺而家隻碟後面）→
 * 半透明層（有歌單欄時，B-086）→ 唱臂 → 字母盤、旋鈕、♥。揀碟時唱臂淡出，淡出期間姿勢變就即時到位（T-036）。
 * 三粒細掣喺貼頂組（BookletLayer）：要喺歌書嘅暗層上面（T-072）。
 * 拎住另一隻碟時（T-048）轉盤都收埋；返去載入嘅碟（顯示嘅碟換咗）唱臂即時到位，唔行開場。
 * 去同返（T-127，D142）：去細唱片機（同字母盤開住轉返）由唱片機替身（MachineGhost）縮細／放大；
 * 㩒細唱片機返去時成部唱片機（SwapMachine）放大返正中，手上隻碟嘅替身喺轉盤下面滑返碟疊。
 * 主頁碟面（T-037）喺唱片夾後面：㩒碟面開弧線歌單；歌單本身（暗層、框、歌名）喺貼頂組（TopGroup）。
 */
export const Turntable = (props: TurntableProps) => {
    const { layout, view, handlers, collapsing = false, swap = NO_SWAP } = props;
    const skip = useTurntableSkip(layout, view, handlers, props.measure);
    const shown = { ...view, armPose: skip.armPose };
    const instant = useSwapInstant(view.album?.id ?? null) || view.armHidden;
    const leadIn = useArmLeadIn(shown.armPose, instant);
    const hubLayer = useHubLayer(view.dial.current, view.dial.open);
    const [liveTurn] = useState(createLiveTurn);
    const shrinking = swap.phase === SWAP_PHASE.SHRINKING;
    const lowerScrews = layout.screws.points.filter(isLowerHalf);
    return (
        <>
            <g data-part="screws">
                <Screws points={lowerScrews} />
            </g>
            {/* 碟等唱針放低之後先轉（leadIn） */}
            <TurntableDeck
                {...props}
                {...{ hubLayer, liveTurn }}
                skip={skip.face}
                spinning={view.spinning && leadIn === null}
            />
            {shrinking && view.mini && (
                <MachineGhost layout={layout} mini={view.mini} phase={SWAP_PHASE.SHRINKING} />
            )}
            <HeldScrim
                layout={layout}
                shown={view.trackColumn !== null && !collapsing}
                screws={lowerScrews}
            />
            <MachineChrome layout={layout} view={shown} leadIn={leadIn} instant={instant} />
            {skip.preview}
            <DialControls {...{ layout, view, handlers, liveTurn }} />
        </>
    );
};
