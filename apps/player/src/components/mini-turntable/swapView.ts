import type { HomeView } from '../../app/homeView';
import { type MachineSwap, SWAP_PHASE } from './useMachineSwap';

type SwapFields = Pick<HomeView, 'armHidden' | 'songHidden' | 'mini'>;

/**
 * 過場期間嘅主頁衍生值（T-127；D142；設計稿第 22 版補一 scene() 嘅 mini、armfade、songfade）：
 * 去細唱片機：縮緊嘅係替身，真嘅細唱片機（連唱臂）縮到位先出現。
 * 返去：放大完先淡入唱臂同左上歌名（chromeFade）；播緊嘅碟照轉（同細唱片機一樣）；三粒細掣唔郁（buttonsHidden 不變）
 */
export const swapView = <View extends SwapFields>(view: View, swap: MachineSwap): View => {
    if (swap.phase === SWAP_PHASE.STILL) return view;
    if (swap.phase === SWAP_PHASE.SHRINKING) {
        return view.mini
            ? { ...view, mini: { ...view.mini, shown: false, spinning: false } }
            : view;
    }
    return { ...view, armHidden: true, songHidden: true };
};
