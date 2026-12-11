import { useState } from 'react';

/**
 * 轉機（手機 ↔ Duo 打開・橫）時電視已經開住 = 新舞台嘅電視一出就係升完嘅樣，唔再由下面升起（S-866）。
 * 電視收埋咗就清返，下次開照升起。喺 render 入面跟住 `split` 更新（React「由 props 調整 state」做法）
 */
export const useTvRisen = (split: boolean, tvOpen: boolean): boolean => {
    const [state, setState] = useState({ split, risen: false });
    if (state.split !== split) setState({ split, risen: tvOpen });
    else if (state.risen && !tvOpen) setState({ split, risen: false });
    return state.risen;
};
