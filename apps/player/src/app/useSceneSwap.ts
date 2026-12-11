import { swapView } from '../components/mini-turntable/swapView';
import { useMachineSwap } from '../components/mini-turntable/useMachineSwap';
import type { HomeView } from './homeView';
import { fadingView, useFavouritesSwap } from './useFavouritesSwap';

/**
 * 大唱片機 ↔ 細唱片機嘅過場（T-127）同過場期間嘅顯示（唱臂、左上歌名、細唱片機）；
 * 播緊時㩒 ♥：先淡出唱臂、細掣、歌名再換碟（T-164）。
 * 手機主頁（HomeScene）同 Duo 打開・橫（SplitScene，CR-030）共用
 */
export const useSceneSwap = (shown: HomeView, onFavourites: () => void) => {
    const favourites = useFavouritesSwap(
        shown.loadedAlbumId !== null && !shown.dial.open,
        onFavourites,
    );
    const swap = useMachineSwap(
        shown.holding,
        shown.dial.open,
        shown.album?.id ?? null,
        shown.loadedAlbumId,
    );
    const view = fadingView(swapView(shown, swap), favourites.fading);
    return { swap, view, fading: favourites.fading, onFavourites: favourites.press };
};
