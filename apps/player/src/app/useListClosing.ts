/*
 * 收弧線歌單嘅過場（T-163；CR-028 D216；設計稿第 28 版 closelist）：㩒暗位、Esc = 先行收起動畫（listCloseMs），
 * 完咗先真正收（場景狀態 + focus 交接）；期間再收唔理。減少動態效果：即刻收。
 * 收緊途中歌單因為其他原因冇咗（例如歌單變咗冇歌）就唔再等。同歌書收返（useBookletClosing）一樣
 */
import { useCallback, useEffect } from 'react';
import { MOTION } from '../config/motion';
import { useDelayedAction } from '../hooks/useDelayedAction';
import { useStable } from '../hooks/useLatest';

export interface ListClosing {
    /** 收緊（動畫期間） */
    closing: boolean;
    /** 收返（㩒暗位、Esc）；冇開或者收緊 = 唔做嘢 */
    close: () => void;
}

/** `open` = 場景狀態入面弧線歌單開咗；`shut` = 真正收（場景狀態） */
export const useListClosing = (open: boolean, shut: () => void): ListClosing => {
    const finish = useStable(shut);
    const { pending, run, cancel } = useDelayedAction(MOTION.scene.listCloseMs);
    useEffect(() => {
        if (!open) cancel();
    }, [open, cancel]);
    const close = useCallback(() => {
        if (open) run(finish);
    }, [open, run, finish]);
    // 收埋咗嗰次 render 已經唔算收緊（effect 取消計時之前）
    return { closing: open && pending, close };
};
