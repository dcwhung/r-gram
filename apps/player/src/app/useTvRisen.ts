import { useState } from 'react';
import type { StageMode } from '../stage/deviceClass';

/**
 * 轉機（手機、Duo 闔上・直 ↔ 打開・直 ↔ 打開・橫 ↔「請打直」；T-166c 由「係咪 split」改為「模式有冇變」）時電視已經開住 =
 * 新舞台嘅電視一出就係升完嘅樣，唔再由下面升起（S-866）。電視收埋咗就清返，下次開照升起。
 * 「已經開住」= 轉機之前嗰次 render 已經開住：同一次 render 先開嘅電視照行開場（B-169 ②）。
 * 喺 render 入面跟住 `mode`、`tvOpen` 更新（React「由 props 調整 state」做法）
 */
export const useTvRisen = (mode: StageMode, tvOpen: boolean): boolean => {
    const [state, setState] = useState({ mode, tvOpen, risen: false });
    if (state.mode !== mode) setState({ mode, tvOpen, risen: state.tvOpen && tvOpen });
    else if (state.tvOpen !== tvOpen) setState({ mode, tvOpen, risen: state.risen && tvOpen });
    return state.risen;
};
