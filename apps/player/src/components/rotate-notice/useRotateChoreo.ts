import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/motion';
import type { ArmPose } from '../tonearm/armPose';
import { type ChoreoStep, changeSteps, type Slot, unloadSteps } from './rotateChoreo';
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
 * 橫向提示頁嘅轉歌編排（CR-024）：載入嘅歌變咗（key 唔同）就行一次編排；同一首歌嘅時間、狀態、
 * 暫停升針照跟最新資料，唔重行。冇歌 = 空盤（碟移走、唱臂泊位）。
 */
export const useRotateChoreo = (target: RotateView | null) => {
    const [state, setState] = useState<ChoreoState>(REST);
    const latest = useRef(target);
    const shownKey = useRef<string | null>(null);
    useEffect(() => {
        latest.current = target;
    });
    const key = target?.key ?? null;
    useEffect(() => {
        if (key === shownKey.current) return undefined;
        const steps = changeOrUnload(key, shownKey.current !== null, latest.current);
        const timers = steps.map((step, index) =>
            setTimeout(() => {
                shownKey.current = step.clear ? null : step.swap ? key : shownKey.current;
                setState((s) => apply(s, step, index === steps.length - 1, latest.current));
            }, step.at),
        );
        return () => timers.forEach(clearTimeout);
    }, [key]);
    const view = target && state.shown?.key === target.key ? target : state.shown;
    if (state.busy) return { view, pose: state.pose, slot: state.slot, textOut: state.textOut };
    return {
        view,
        pose: view ? view.armPose : ('parked' as const),
        slot: view ? ('centre' as const) : ('left' as const),
        textOut: false,
    };
};

const changeOrUnload = (key: string | null, hasPrevious: boolean, target: RotateView | null) => {
    const reduceMotion = prefersReducedMotion();
    return key === null || !target
        ? unloadSteps(reduceMotion)
        : changeSteps({ hasPrevious, reduceMotion, pose: target.armPose });
};
