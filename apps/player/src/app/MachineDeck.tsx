import { HeldScrim } from '../components/held-tracks/HeldScrim';
import { Screws } from '../components/metal/Screws';
import type { LiveTurn } from '../components/disc-stack/liveTurn';
import { useHubLayer } from '../components/disc-stack/useHubLayer';
import { MachineGhost } from '../components/mini-turntable/MachineGhost';
import { NO_SWAP, SWAP_PHASE } from '../components/mini-turntable/useMachineSwap';
import { useArmLeadIn } from '../components/tonearm/useArmLeadIn';
import { useSwapInstant } from '../components/tonearm/useSwapInstant';
import type { Point } from '../stage/layouts';
import { MachineChrome } from './MachineChrome';
import { useTurntableSkip } from './SkipLayer';
import type { TurntableProps } from './Turntable';
import { TurntableDeck } from './TurntableHub';

export interface MachineDeckProps extends TurntableProps {
    /** 碟疊嘅小數位置：旋鈕（DialControls）寫，碟疊讀；兩邊可以喺唔同屏（Duo 打開・橫，CR-030） */
    liveTurn: LiveTurn;
    /** 同唱片機一齊畫嘅螺絲（手機：左下，FR-039；Duo 右屏：右邊兩角） */
    screws: readonly Point[];
    /**
     * 有歌單欄時碟上面嘅半透明層（B-086）：手機有；Duo 右屏冇（歌單欄喺左屏，設計稿 part = 'deck' 冇 listScrim）
     */
    scrim: boolean;
}

/**
 * 唱片機本身（冇字母盤、旋鈕、♥：嗰啲係 DialControls）：螺絲 → 轉盤、碟（唱片夾緊接喺而家隻碟後面）→
 * 唱片機替身（縮去細唱片機，T-127）→ 半透明層 → 唱臂 → 撥緊嘅預覽（T-140）。
 * 揀碟時唱臂淡出，淡出期間姿勢變就即時到位（T-036）；碟等唱針放低之後先轉（leadIn）。
 * 手機由 Turntable 同字母盤砌埋一齊；Duo 打開・橫右屏（SplitScene）單獨用
 */
export const MachineDeck = (props: MachineDeckProps) => {
    const { layout, view, handlers, liveTurn, screws, swap = NO_SWAP } = props;
    const skip = useTurntableSkip(layout, view, handlers, props.measure);
    const shown = { ...view, armPose: skip.armPose };
    const instant = useSwapInstant(view.album?.id ?? null) || view.armHidden;
    const leadIn = useArmLeadIn(shown.armPose, instant);
    const hubLayer = useHubLayer(view.dial.current, view.dial.open);
    const shrinking = swap.phase === SWAP_PHASE.SHRINKING;
    return (
        <>
            <g data-part="screws">
                <Screws points={screws} />
            </g>
            <TurntableDeck
                {...props}
                {...{ hubLayer, liveTurn }}
                skip={skip.face}
                spinning={view.spinning && leadIn === null}
            />
            {shrinking && view.mini && (
                <MachineGhost layout={layout} mini={view.mini} phase={SWAP_PHASE.SHRINKING} />
            )}
            {props.scrim && (
                <HeldScrim
                    layout={layout}
                    shown={view.trackColumn !== null && !props.collapsing}
                    screws={screws}
                />
            )}
            <MachineChrome layout={layout} view={shown} leadIn={leadIn} instant={instant} />
            {skip.preview}
        </>
    );
};
