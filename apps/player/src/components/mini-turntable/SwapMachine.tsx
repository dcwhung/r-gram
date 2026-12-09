import { type ReactNode, useLayoutEffect } from 'react';
import type { DialEntry } from '../../app/dialView';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import { ChromeFade } from '../chrome-fade/ChromeFade';
import { Platter } from '../platter/Platter';
import { HeldGhost } from './HeldGhost';
import type { MachineLook } from './MachineBody';
import { MachineGhost } from './MachineGhost';
import { miniMachineTransform } from './miniMachine';
import { growsInPlace, standInPhase, SWAP_PHASE, type SwapState } from './useMachineSwap';
import './machineSwap.css';

interface SwapMachineProps {
    layout: StageLayout;
    /** 拎住另一隻碟（大唱片機縮咗去細唱片機） */
    holding: boolean;
    swap: SwapState;
    /** 轉盤上面嘅碟（搵手上嗰隻嘅樣） */
    entries: readonly DialEntry[];
    /** 碟停定（useHubLayer）：放大返去時碟即時到位，壓碟即刻返上碟面 */
    onLanded: () => void;
    /** 載入嘅碟嘅樣（替身用）；冇歌載入 = null */
    look: MachineLook | null;
    /** 轉盤上面嘅嘢（壓碟、碟疊） */
    children: ReactNode;
}

/**
 * 碟即時到位（冇滑）：壓碟即刻返上碟面，唔使等 useHubLayer 嘅後備計時（T-118「碟滑緊時壓碟喺碟下面」唔適用）。
 * 喺畫之前做（layout effect），唔會見到一格冇壓碟
 */
const useLandAtOnce = (snapped: boolean, onLanded: () => void) => {
    useLayoutEffect(() => {
        if (snapped) onLanded();
    }, [snapped, onLanded]);
};

/**
 * 大唱片機（貼底組，螺絲之後）：轉盤 + 碟疊（T-127；Functional Spec D142；設計稿第 22 版補一 scene() 嘅
 * heldghost 同 machine）。拎住另一隻碟時轉盤收埋（T-048）。去細唱片機（替身喺碟疊上面，Turntable 畫）、
 * 字母盤開住轉返（替身喺碟疊下面）：由唱片機替身做（MachineGhost），轉盤即時收埋／出現。㩒細唱片機返去：成部唱片機由細唱片機位置放大返正中（碟即時到位，
 * 設計稿 returnToMachine()），手上隻碟嘅替身喺轉盤下面滑返碟疊
 */
export const SwapMachine = (props: SwapMachineProps) => {
    const { layout, holding, swap, entries, onLanded, look, children } = props;
    const { extraUnits } = useStageFitContext();
    const growing = growsInPlace(swap);
    useLandAtOnce(growing, onLanded);
    const held = entries.find((entry) => entry.albumId === swap.heldAlbumId);
    const style = growing
        ? cssVars({ '--ghost-mini': miniMachineTransform(layout, extraUnits) })
        : undefined;
    return (
        <>
            {held && <HeldGhost layout={layout} entry={held} />}
            <g data-part="machine" className="machine" data-growing={growing} style={style}>
                <ChromeFade
                    part="platter-fade"
                    hidden={holding || standInPhase(swap) !== null}
                    instant={swap.instant}
                >
                    <Platter layout={layout} />
                </ChromeFade>
                {/* 字母盤開住轉返：替身喺碟疊下面放大，散開嘅碟照喺佢上面（完咗唔會跳） */}
                {standInPhase(swap) === SWAP_PHASE.GROWING && look && (
                    <MachineGhost layout={layout} mini={look} phase={SWAP_PHASE.GROWING} />
                )}
                {children}
            </g>
        </>
    );
};
