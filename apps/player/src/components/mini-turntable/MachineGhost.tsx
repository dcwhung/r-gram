import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import { type MachineLook, MachineBody } from './MachineBody';
import { miniMachineTransform } from './miniMachine';
import { SWAP_PHASE, type SwapPhase } from './useMachineSwap';
import './machineSwap.css';

/** 冇 transform（大唱片機原位） */
const IN_PLACE = 'none';

interface MachineGhostProps {
    layout: StageLayout;
    /** 載入嘅碟嘅樣（細唱片機嗰隻） */
    mini: MachineLook;
    phase: Exclude<SwapPhase, typeof SWAP_PHASE.STILL>;
}

/**
 * 唱片機替身（T-127；Functional Spec D142；設計稿第 22 版補一 machineGhost()）：轉盤 + 載入嘅碟 + 壓碟
 *（冇唱臂）由正中縮去右上角細唱片機嘅位置（去），或者字母盤開住轉返載入嘅碟時倒轉放大返正中（返；碟疊開住，
 * 真嘅唱片機唔可以成部放大）。
 * 喺貼底組畫（同大唱片機一樣）；細唱片機喺貼頂組，高身手機兩組之間多咗 extraUnits，所以終點向上移返咁多。
 * 動畫喺 machineSwap.css（只郁 transform）；inline transform = 終點，動畫完咗都停喺度。只係畫面
 */
export const MachineGhost = ({ layout, mini, phase }: MachineGhostProps) => {
    const { extraUnits } = useStageFitContext();
    const atMini = miniMachineTransform(layout, extraUnits);
    const style = {
        ...cssVars({ '--ghost-mini': atMini }),
        transform: phase === SWAP_PHASE.SHRINKING ? atMini : IN_PLACE,
    };
    return (
        <g
            data-part="machine-ghost"
            className="machine-ghost"
            data-direction={phase}
            style={style}
            aria-hidden="true"
            pointerEvents="none"
        >
            <MachineBody layout={layout} look={mini} spinning={false} />
        </g>
    );
};
