import { MOTION } from '../config/motion';
import { usePulse } from '../hooks/usePulse';
import { prefersReducedMotion } from '../utils/motion';

/** 打開過場最長嗰部分：歌名遲 listLineFanDelayMs 先沿弧線展開 listLineFanMs（暗層 300 已經完） */
const OPENING_MS = MOTION.scene.listLineFanDelayMs + MOTION.scene.listLineFanMs;

/**
 * 弧線歌單啱啱打開（D127；設計稿第 21 版 openList() 嘅 listOpen）：由邊度開都同歌書一樣行一次打開過場
 *（暗層淡入、歌名沿弧線展開；第 23 版補四冇框線）。打開嗰次 render 決定（減少動態效果 = 冇），行完就變返 false，
 * 之後捲動、重畫唔會再播。打開嗰次 render 就要有過場嘅 class，唔好閃一格（`usePulse`）
 */
const playsEntrance = (open: boolean): boolean => open && !prefersReducedMotion();

export const useListEntrance = (open: boolean): boolean =>
    usePulse(open, OPENING_MS, playsEntrance);
