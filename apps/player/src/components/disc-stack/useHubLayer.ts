import { useCallback, useEffect, useState } from 'react';
import { MOTION } from '../../config/motion';
import { durationFor } from '../../utils/motion';

/** 碟滑幾耐（discStack.css：位置用 discChange、淡入淡出用 chromeFade），取長嗰個 */
const slideMs = () => durationFor(Math.max(MOTION.scene.discChangeMs, MOTION.scene.chromeFadeMs));

interface Landing {
    current: number;
    moving: boolean;
}

/**
 * 換咗碟（`current` 變）之後，新嘅碟滑緊去轉盤未停定（T-118）。停定以而家隻碟嘅 transform 過場完（`land()`，
 * DiscStack 嘅 transitionend）為準；CSS 過場遲咗開始（S-299），所以後備計時喺滑動時間之後再等 discLandSlack。
 * 第一次 render 唔算；減少動態效果冇過場 = 永遠 false
 */
const useDiscLanding = (current: number) => {
    const [state, setState] = useState<Landing>({ current, moving: false });
    const changed = state.current !== current;
    // React「render 期間調整 state」：同一次 commit 已經用到新值
    if (changed) setState({ current, moving: slideMs() > 0 });
    useEffect(() => {
        if (!state.moving) return undefined;
        const fallbackMs = slideMs() + MOTION.scene.discLandSlackMs;
        const timer = setTimeout(
            () => setState((latest) => ({ ...latest, moving: false })),
            fallbackMs,
        );
        return () => clearTimeout(timer);
    }, [state]);
    const land = useCallback(
        () => setState((latest) => (latest.moving ? { ...latest, moving: false } : latest)),
        [],
    );
    // W-081：擰緊之後鬆手，碟疊沿弧線吸附（一次過場）：當再滑緊，等停定或者後備計時
    const snap = useCallback(
        () => setState((latest) => ({ ...latest, moving: slideMs() > 0 })),
        [],
    );
    return { moving: changed ? slideMs() > 0 : state.moving, land, snap };
};

interface Sinking {
    open: boolean;
    sunk: boolean;
}

/**
 * 字母盤開住：壓碟喺碟面淡出（chromeFade），淡出完先沉落所有碟下面（設計稿互動格：否則會一下俾碟蓋住）；
 * 收起即刻返上碟面。減少動態效果冇淡出，即刻沉
 */
const useSunkWhileOpen = (open: boolean): boolean => {
    const fadeMs = () => durationFor(MOTION.scene.chromeFadeMs);
    const [state, setState] = useState<Sinking>({ open, sunk: open });
    const changed = state.open !== open;
    if (changed) setState({ open, sunk: open && fadeMs() === 0 });
    useEffect(() => {
        if (!state.open || state.sunk) return undefined;
        const timer = setTimeout(() => setState({ open: true, sunk: true }), fadeMs());
        return () => clearTimeout(timer);
    }, [state]);
    return changed ? open && fadeMs() === 0 : state.sunk;
};

export interface HubLayer {
    /** 字母盤開住：壓碟淡出 */
    faded: boolean;
    /** 壓碟畫喺轉盤層（所有碟下面），真嗰個收埋 */
    under: boolean;
    /** 新嘅碟滑緊去轉盤：focus 框唔畫喺郁緊嘅碟上面（S-295） */
    sliding: boolean;
    /** 而家隻碟停定（DiscStack 嘅 transitionend） */
    onLanded: () => void;
    /** 擰緊之後鬆手：碟疊吸附緊（W-081；DiscStack 話） */
    onSnap: () => void;
}

/**
 * 唱片壓碟喺邊層、淡出未（Functional Spec D125；設計稿第 21 版 discs() 嘅 clampLayer）：字母盤開住時淡出、
 * 淡出完喺所有碟下面，收起即刻返上碟面再淡入；新嘅碟滑緊去轉盤時喺所有碟下面（T-118）
 */
export const useHubLayer = (current: number, open: boolean): HubLayer => {
    const { moving, land, snap } = useDiscLanding(current);
    const sunk = useSunkWhileOpen(open);
    return { faded: open, under: sunk || moving, sliding: moving, onLanded: land, onSnap: snap };
};
