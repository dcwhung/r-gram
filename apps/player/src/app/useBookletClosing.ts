/*
 * 收返歌書嘅過場（Technical Spec「歌書過場」；設計稿 ACTIONS.info、BOOK_CLOSE_MS）：㩒 i、㩒暗位、Esc =
 * 先行收返動畫（bookletCloseMs），完咗先真正轉場景狀態；期間再㩒 i（或者 Esc）唔做嘢。減少動態效果：即刻收。
 * 收返途中歌書因為其他原因冇咗（例如開 MV：電視即刻取代歌書）就唔再等。打開冇等：一 mount 就行打開動畫。
 */
import { useCallback, useEffect } from 'react';
import { MOTION } from '../config/motion';
import { useDelayedAction } from '../hooks/useDelayedAction';
import { useStable } from '../hooks/useLatest';

export interface BookletClosing {
    /** 收返緊（動畫期間） */
    closing: boolean;
    /** 收返（㩒暗位、Esc）；冇開或者收緊 = 唔做嘢 */
    close: () => void;
    /** i 掣：冇開 = 開；開咗 = 收返 */
    press: () => void;
}

/** `open` = 場景狀態入面歌書開咗；`toggle` = 真正開／收（場景狀態） */
export const useBookletClosing = (open: boolean, toggle: () => void): BookletClosing => {
    const flip = useStable(toggle);
    const { pending, run, cancel } = useDelayedAction(MOTION.scene.bookletCloseMs);
    // 收埋咗（收完、或者被電視取代）：唔再等，下次打開由頭嚟
    useEffect(() => {
        if (!open) cancel();
    }, [open, cancel]);
    const close = useCallback(() => {
        if (open) run(flip);
    }, [open, run, flip]);
    const press = useCallback(() => (open ? close() : flip()), [open, close, flip]);
    // 收埋咗嗰次 render 已經唔算收緊（effect 取消計時之前）
    return { closing: open && pending, close, press };
};
