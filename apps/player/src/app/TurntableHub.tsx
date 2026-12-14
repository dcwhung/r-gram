import type { RefObject } from 'react';
import { DiscStack } from '../components/disc-stack/DiscStack';
import type { LiveTurn } from '../components/disc-stack/liveTurn';
import { StackHit } from '../components/disc-stack/StackHit';
import type { HubLayer } from '../components/disc-stack/useHubLayer';
import { SwapMachine } from '../components/mini-turntable/SwapMachine';
import { growsInPlace, NO_SWAP } from '../components/mini-turntable/useMachineSwap';
import { Spindle } from '../components/spindle/Spindle';
import type { StageLayout } from '../stage/layouts';
import { DiscFace, type DiscFaceSkip } from './DiscFace';
import type { HomeView } from './homeView';
import { SpindleUnder } from './SpindleUnder';
import type { TurntableProps } from './Turntable';

interface TurntableHubProps {
    layout: StageLayout;
    view: HomeView;
    onSpindle: () => void;
    onOpenList: () => void;
    spindleRef: RefObject<SVGGElement | null>;
    faceRef: RefObject<SVGPathElement | null>;
    hubLayer: HubLayer;
    /** 碟面上下撥（T-140） */
    skip: DiscFaceSkip;
}

/**
 * 緊接喺而家隻碟後面：唱片壓碟，再上面係碟面嘅感應範圍（中間留返壓碟嘅位；T-037，只喺開得歌單時先有；
 * T-140 喺度上下撥）。壓碟喺碟下面時（`hubLayer.under`：碟滑緊 T-118、字母盤開住 D125）佢嘅樣收埋
 *（轉盤層嗰份喺碟下面），個掣照喺度
 */
const TurntableHub = ({
    layout,
    view,
    onSpindle,
    onOpenList,
    spindleRef,
    faceRef,
    hubLayer,
    skip,
}: TurntableHubProps) => (
    <>
        <Spindle
            ref={spindleRef}
            layout={layout}
            mode={view.spindle}
            target={view.spindleTarget}
            progress={view.progress}
            accent={view.accent}
            // 電視開住時唱片夾喺電視後面（T-060）、字母盤開住時（B-086 ④），useHome 唔理；停用令讀屏用戶知（S-073）
            disabled={view.mvOpen || view.dial.open}
            concealed={hubLayer.under}
            sliding={hubLayer.sliding}
            faded={hubLayer.faded}
            onPress={onSpindle}
        />
        {view.canOpenList && (
            <DiscFace ref={faceRef} layout={layout} onPress={onOpenList} skip={skip} />
        )}
    </>
);

interface DeckProps extends TurntableProps {
    hubLayer: HubLayer;
    liveTurn: LiveTurn;
    spinning: boolean;
    skip: DiscFaceSkip;
}

/**
 * 轉盤上面嘅碟（連大唱片機 ↔ 細唱片機嘅過場，T-127）；唱片夾同碟面緊接喺而家隻碟後面。
 * 字母盤開住時碟疊上面有揀碟範圍（StackHit，CR-032）：同旋鈕共用 liveTurn，所以 Duo 打開・橫左屏指針都跟
 */
export const TurntableDeck = ({
    layout,
    view,
    handlers,
    hubLayer,
    liveTurn,
    spinning,
    skip,
    spindleRef,
    faceRef,
    swap = NO_SWAP,
}: DeckProps) => (
    <SwapMachine
        layout={layout}
        holding={view.holding}
        swap={swap}
        entries={view.dial.entries}
        onLanded={hubLayer.onLanded}
        look={view.mini}
    >
        {hubLayer.under && <SpindleUnder layout={layout} view={view} faded={hubLayer.faded} />}
        <DiscStack
            {...{ layout, liveTurn, spinning }}
            entries={view.dial.entries}
            current={view.dial.current}
            open={view.dial.open}
            onLanded={hubLayer.onLanded}
            onSnap={hubLayer.onSnap}
            // 唱片機由細唱片機放大返嚟：碟即時到位（B-110 ①；SwapMachine 嘅 data-growing 同一個判斷）
            instant={growsInPlace(swap)}
        >
            <TurntableHub
                {...{ layout, view, hubLayer, skip, spindleRef, faceRef }}
                onSpindle={handlers.onSpindle}
                onOpenList={handlers.onOpenList}
            />
        </DiscStack>
        <StackHit
            {...{ layout, liveTurn }}
            positions={view.dial.positions}
            current={view.dial.current}
            open={view.dial.open}
            onTurn={handlers.onTurn}
            onGrab={handlers.onKnobGrab}
        />
    </SwapMachine>
);
