/*
 * ♥ 換碟嘅次序（T-164；CR-028；設計稿 swapAlbum）：有碟載入（播緊、暫停）而字母盤收埋時㩒 ♥ =
 * 唱臂、三粒細掣、左上歌名先淡出（chromeFadeMs），睇唔到嗰陣先換碟（再行碟疊、去細唱片機嘅過場），
 * 換完細掣淡入返。期間再㩒唔理。冇碟載入、字母盤開住（唱臂細掣本身已經淡咗）、減少動態效果：即刻換
 */
import { useCallback } from 'react';
import { MOTION } from '../config/motion';
import { useDelayedAction } from '../hooks/useDelayedAction';
import { useStable } from '../hooks/useLatest';

export interface FavouritesSwap {
    /** 淡出緊（換碟之前） */
    fading: boolean;
    /** 㩒 ♥ */
    press: () => void;
}

/** `fadesFirst` = 要先淡出（有碟載入、字母盤收埋）；`toggle` = 真正換碟（場景狀態） */
export const useFavouritesSwap = (fadesFirst: boolean, toggle: () => void): FavouritesSwap => {
    const swap = useStable(toggle);
    const { pending, run } = useDelayedAction(MOTION.scene.chromeFadeMs);
    const press = useCallback(() => run(swap, fadesFirst), [run, swap, fadesFirst]);
    return { fading: pending, press };
};

/** 淡出緊時唔做（Review W-109；設計稿 swapping 擋住 back、list）：免得換碟嗰陣用咗已經變咗嘅狀態 */
export const unlessFading = (fading: boolean, action: () => void) => (): void => {
    if (!fading) action();
};

/** 淡出緊：唱臂、細掣、歌名當收埋（ChromeFade 做淡出） */
export const fadingView = <
    View extends { armHidden: boolean; buttonsHidden: boolean; songHidden: boolean },
>(
    view: View,
    fading: boolean,
): View => (fading ? { ...view, armHidden: true, buttonsHidden: true, songHidden: true } : view);
