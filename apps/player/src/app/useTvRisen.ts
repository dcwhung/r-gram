import { useState } from 'react';
import type { StageMode } from '../stage/deviceClass';

/**
 * 轉機（手機、Duo 闔上・直 ↔ 打開・直 ↔ 打開・橫 ↔「請打直」；T-166c 由「係咪 split」改為「模式有冇變」）時電視已經開住 =
 * 新舞台嘅電視一出就係升完嘅樣，唔再由下面升起（S-866）。電視收埋咗就清返，下次開照升起。
 * 喺 render 入面跟住 `mode` 更新（React「由 props 調整 state」做法）
 */
export const useTvRisen = (mode: StageMode, tvOpen: boolean): boolean => {
    const [state, setState] = useState({ mode, risen: false });
    if (state.mode !== mode) setState({ mode, risen: tvOpen });
    else if (state.risen && !tvOpen) setState({ mode, risen: false });
    return state.risen;
};
