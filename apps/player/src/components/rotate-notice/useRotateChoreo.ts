import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/motion';
import type { ArmPose } from '../tonearm/armPose';
import { type ChoreoStep, changeSteps, restoreSteps, type Slot, unloadSteps } from './rotateChoreo';
import type { RotateView } from './rotateView';

interface ChoreoState {
    shown: RotateView | null;
    /** 編排進行緊：姿勢、碟位置跟編排；完咗就跟最新載入嘅歌 */
    busy: boolean;
    pose: ArmPose;
    slot: Slot;
    textOut: boolean;
}

const REST: ChoreoState = {
    shown: null,
    busy: false,
    pose: 'parked',
    slot: 'left',
    textOut: false,
};

const apply = (state: ChoreoState, step: ChoreoStep, last: boolean, latest: RotateView | null) => ({
    ...state,
    ...step.patch,
    shown: step.swap ? latest : step.clear ? null : state.shown,
    busy: !last,
});

/**
 * 橫向提示頁嘅轉歌編排（CR-025）：載入嘅歌變咗（key 唔同）就行一次編排；同一首歌嘅時間、狀態、
 * 暫停升針照跟最新資料，唔重行。冇歌 = 空盤（碟移走、唱臂泊位）。
 */
export const useRotateChoreo = (target: RotateView | null) => {
    const [state, setState] = useState<ChoreoState>(REST);
    const latest = useRef(target);
    const shownKey = useRef<string | null>(null);
    /** 編排行緊（未行到最後一步）：被打斷先會留低 true */
    const unfinished = useRef(false);
    useEffect(() => {
        latest.current = target;
    });
    const key = target?.key ?? null;
    useEffect(() => {
        const settled = key === shownKey.current && !unfinished.current;
        if (settled) return undefined;
        const steps = planSteps(key, shownKey.current, latest.current);
        const timers = steps.map((step, index) =>
            setTimeout(() => {
                const last = index === steps.length - 1;
                shownKey.current = step.clear ? null : step.swap ? key : shownKey.current;
                unfinished.current = !last;
                setState((s) => apply(s, step, last, latest.current));
            }, step.at),
        );
        return () => timers.forEach(clearTimeout);
    }, [key]);
    return outputOf(state, target);
};

/** 編排進行緊跟編排；完咗跟最新載入嘅歌（同一首歌嘅時間、狀態、暫停升針即時跟） */
const outputOf = (state: ChoreoState, target: RotateView | null) => {
    const view = target && state.shown?.key === target.key ? target : state.shown;
    if (state.busy) return { view, pose: state.pose, slot: state.slot, textOut: state.textOut };
    return {
        view,
        pose: view ? view.armPose : ('parked' as const),
        slot: view ? ('centre' as const) : ('left' as const),
        textOut: false,
    };
};

/** 揀編排：冇歌 = 退場；轉返已顯示嗰首（途中被打斷）= 回位；否則換碟 */
const planSteps = (key: string | null, shownKey: string | null, target: RotateView | null) => {
    const reduceMotion = prefersReducedMotion();
    if (key === null || !target) return unloadSteps(reduceMotion);
    if (key === shownKey) return restoreSteps({ reduceMotion, pose: target.armPose });
    return changeSteps({ hasPrevious: shownKey !== null, reduceMotion, pose: target.armPose });
};
