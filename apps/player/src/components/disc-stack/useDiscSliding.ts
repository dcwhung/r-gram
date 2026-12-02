import { useEffect, useState } from 'react';
import { MOTION } from '../../config/motion';
import { durationFor } from '../../utils/motion';

/** 碟滑幾耐（discStack.css：位置用 discChange、淡入淡出用 chromeFade），取長嗰個 */
const slideMs = () => durationFor(Math.max(MOTION.scene.discChangeMs, MOTION.scene.chromeFadeMs));

interface SlideState {
    current: number;
    open: boolean;
    sliding: boolean;
}

/**
 * 碟疊入面嘅碟滑緊未（T-118）：轉咗碟（`current` 變）或者字母盤開收（其他碟沿弧線滑入、滑走），
 * 由嗰次 render 起到碟停定（最後一次變之後計）= true。第一次 render 唔算；減少動態效果冇過場 = 永遠 false
 */
export const useDiscSliding = (current: number, open: boolean): boolean => {
    const [state, setState] = useState<SlideState>({ current, open, sliding: false });
    const changed = state.current !== current || state.open !== open;
    // React「render 期間調整 state」：同一次 commit 已經用到新值
    if (changed) setState({ current, open, sliding: slideMs() > 0 });
    useEffect(() => {
        if (!state.sliding) return undefined;
        const timer = setTimeout(
            () => setState((latest) => ({ ...latest, sliding: false })),
            slideMs(),
        );
        return () => clearTimeout(timer);
    }, [state]);
    return changed ? slideMs() > 0 : state.sliding;
};
