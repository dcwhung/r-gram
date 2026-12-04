import { useEffect, useState } from 'react';
import { MOTION } from '../../config/motion';
import { prefersReducedMotion } from '../../utils/motion';

/** 弧線嘅樣：照常、收埋（直排出咗）、淡返出嚟緊 */
export type RollLook = 'shown' | 'hidden' | 'showing';

export interface PausedSwap {
    /** 直排要唔要畫（淡走緊都要） */
    column: boolean;
    /** 直排見唔見到（淡入淡出經 fill-opacity 嘅 CSS 過場） */
    shown: boolean;
    roll: RollLook;
}

interface Phase {
    paused: boolean;
    /** 過場完咗未 */
    settled: boolean;
}

const lookOf = ({ paused, settled }: Phase): PausedSwap => {
    if (paused) return { column: true, shown: settled, roll: 'hidden' };
    return settled
        ? { column: false, shown: false, roll: 'shown' }
        : { column: true, shown: false, roll: 'showing' };
};

/**
 * 暫停 ↔ 再播：弧線同直排交叉淡入淡出（T-141；設計稿第 24 版補一 B ⑤，MOTION.chromeFadeMs）。
 * 暫停：直排畫出嚟（透明），下一格先變光（等 CSS 過場由 0 開始）；弧線同時淡走。再播：直排淡走，chromeFadeMs 之後拎走；
 * 弧線淡返出嚟。減少動態效果：即時換。一開始已經暫停（打開歌書嗰陣）= 直接係直排
 */
export const usePausedSwap = (paused: boolean): PausedSwap => {
    const [phase, setPhase] = useState<Phase>({ paused, settled: true });
    if (phase.paused !== paused) setPhase({ paused, settled: prefersReducedMotion() });
    useEffect(() => {
        if (phase.settled) return undefined;
        const settle = () => setPhase((current) => ({ ...current, settled: true }));
        if (phase.paused) {
            const frame = requestAnimationFrame(settle);
            return () => cancelAnimationFrame(frame);
        }
        const timer = setTimeout(settle, MOTION.scene.chromeFadeMs);
        return () => clearTimeout(timer);
    }, [phase]);
    return lookOf(phase);
};
