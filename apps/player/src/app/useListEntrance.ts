import { useEffect, useState } from 'react';
import { MOTION } from '../config/motion';
import { prefersReducedMotion } from '../utils/motion';

/** 打開過場最長嗰部分：歌名遲 listLineFanDelayMs 先沿弧線展開 listLineFanMs（暗層 300 已經完） */
const OPENING_MS = MOTION.scene.listLineFanDelayMs + MOTION.scene.listLineFanMs;

/**
 * 弧線歌單啱啱打開（D127；設計稿第 21 版 openList() 嘅 listOpen）：由邊度開都同歌書一樣行一次打開過場
 *（暗層淡入、歌名沿弧線展開；第 23 版補四冇框線）。打開嗰次 render 決定（減少動態效果 = 冇），行完就變返 false，
 * 之後捲動、重畫唔會再播
 */
export const useListEntrance = (open: boolean): boolean => {
    const [wasOpen, setWasOpen] = useState(open);
    const [entering, setEntering] = useState(false);
    // 「render 期間調整 state」：打開嗰次 render 就要有過場嘅 class，唔好閃一格
    if (wasOpen !== open) {
        setWasOpen(open);
        setEntering(open && !prefersReducedMotion());
    }
    useEffect(() => {
        if (!entering) return undefined;
        const timer = setTimeout(() => setEntering(false), OPENING_MS);
        return () => clearTimeout(timer);
    }, [entering]);
    return entering;
};
