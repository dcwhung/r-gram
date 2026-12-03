import { type RefObject, useState } from 'react';
import { DiscStack } from '../components/disc-stack/DiscStack';
import { createLiveTurn } from '../components/disc-stack/liveTurn';
import { type HubLayer, useHubLayer } from '../components/disc-stack/useHubLayer';
import { HeldScrim } from '../components/held-tracks/HeldScrim';
import { Screws } from '../components/metal/Screws';
import { MachineGhost } from '../components/mini-turntable/MachineGhost';
import { SwapMachine } from '../components/mini-turntable/SwapMachine';
import { NO_SWAP, SWAP_PHASE, type SwapState } from '../components/mini-turntable/useMachineSwap';
import { Spindle } from '../components/spindle/Spindle';
import { useArmLeadIn } from '../components/tonearm/useArmLeadIn';
import { useSwapInstant } from '../components/tonearm/useSwapInstant';
import { DESIGN_HEIGHT } from '../stage/fitStage';
import type { Point, StageLayout } from '../stage/layouts';
import { DialControls, type DialHandlers } from './DialControls';
import { DiscFace } from './DiscFace';
import type { HomeView } from './homeView';
import { MachineChrome } from './MachineChrome';
import { SpindleUnder } from './SpindleUnder';

export interface HomeHandlers extends DialHandlers {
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

interface TurntableProps {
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
}

/**
 * 緊接喺而家隻碟後面：唱片壓碟，再上面係碟面嘅感應範圍（中間留返壓碟嘅位；T-037，只喺開得歌單時先有）。
 * 壓碟喺碟下面時（`hubLayer.under`：碟滑緊 T-118、字母盤開住 D125）佢嘅樣收埋（轉盤層嗰份喺碟下面），個掣照喺度
 */
const Hub = ({ layout, view, handlers, spindleRef, faceRef, hubLayer }: HubProps) => (
    <>
        <Spindle
            ref={spindleRef}
            layout={layout}
            mode={view.spindle}
            progress={view.progress}
            accent={view.accent}
            // 電視開住時唱片夾喺電視後面（T-060）、字母盤開住時（B-086 ④），useHome 唔理；停用令讀屏用戶知（S-073）
            disabled={view.mvOpen || view.dial.open}
            concealed={hubLayer.under}
            sliding={hubLayer.sliding}
            faded={hubLayer.faded}
            onPress={handlers.onSpindle}
        />
        {view.canOpenList && (
            <DiscFace ref={faceRef} layout={layout} onPress={handlers.onOpenList} />
        )}
    </>
);

type HubProps = TurntableProps & { hubLayer: HubLayer };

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
    const instant = useSwapInstant(view.album?.id ?? null) || view.armHidden;
    const leadIn = useArmLeadIn(view.armPose, instant);
    const hubLayer = useHubLayer(view.dial.current, view.dial.open);
    const [liveTurn] = useState(createLiveTurn);
    const shrinking = swap.phase === SWAP_PHASE.SHRINKING;
    const lowerScrews = layout.screws.points.filter(isLowerHalf);
    return (
        <>
            <g data-part="screws">
                <Screws points={lowerScrews} />
            </g>
            <SwapMachine
                layout={layout}
                holding={view.holding}
                swap={swap}
                entries={view.dial.entries}
                onLanded={hubLayer.onLanded}
                look={view.mini}
            >
                {hubLayer.under && (
                    <SpindleUnder layout={layout} view={view} faded={hubLayer.faded} />
                )}
                {/* 碟等唱針放低之後先轉（leadIn） */}
                <DiscStack
                    {...{ layout, liveTurn }}
                    entries={view.dial.entries}
                    current={view.dial.current}
                    open={view.dial.open}
                    spinning={view.spinning && leadIn === null}
                    onLanded={hubLayer.onLanded}
                    onSnap={hubLayer.onSnap}
                >
                    <Hub {...props} hubLayer={hubLayer} />
                </DiscStack>
            </SwapMachine>
            {shrinking && view.mini && (
                <MachineGhost layout={layout} mini={view.mini} phase={SWAP_PHASE.SHRINKING} />
            )}
            <HeldScrim
                layout={layout}
                shown={view.trackColumn !== null && !collapsing}
                screws={lowerScrews}
            />
            <MachineChrome layout={layout} view={view} leadIn={leadIn} instant={instant} />
            <DialControls {...{ layout, view, handlers, liveTurn }} />
        </>
    );
};
