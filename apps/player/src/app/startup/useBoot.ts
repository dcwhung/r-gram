import { useState } from 'react';
import type { MvController } from '../../mv/mvController';
import type { PlaybackController } from '../../playback/playbackController';
import { type Home, useHome } from '../useHome';
import type { StartupDeps } from './startupDeps';
import type { StartupPhase } from './startupState';
import { usePreloadExit, type PreloadExit } from './usePreloadExit';
import { useCoverPreload, useStartup, useTexturesReady } from './useStartup';

export interface PreloadStatus {
    phase: StartupPhase;
    /** 0–1 */
    progress: number;
    exit: PreloadExit;
    retry: () => void;
    /** Preload 畫面報進度線仲郁緊未（T-137）：郁緊就遲啲先淡出，見 usePreloadExit */
    onBarMoving: (moving: boolean) => void;
}

export interface Boot {
    home: Home;
    preload: PreloadStatus;
}

/**
 * 開 app（T-034）：Preload 載入三項 → 主頁。
 * 封面喺 catalog 第一次到嗰陣由 useHome 揀一次（CR-005 D56，`pickCoverVariants()`，只放記憶體）；
 * Preload 預載嘅就係第一隻碟揀中嗰張，所以主頁一出就有圖；主頁紋理亦喺 Preload 期間畫好（U-34）。
 */
export const useBoot = (
    deps: StartupDeps,
    playback: PlaybackController,
    mv?: MvController,
): Boot => {
    const startup = useStartup(deps);
    const home = useHome(startup.catalog, playback, deps.random, undefined, mv);
    useCoverPreload(startup.catalog, home.covers, deps, startup.coverSettled);
    const [barMoving, onBarMoving] = useState(false);
    // U-34：主頁紋理未畫好當進度線未行完：畫好先停一停、淡出（唔使再等最後一步）
    const texturesReady = useTexturesReady(deps.warmTextures);
    const exit = usePreloadExit(
        startup.phase === 'ready',
        barMoving || !texturesReady,
        home.finishPreload,
    );
    const { phase, progress, retry } = startup;
    return { home, preload: { phase, progress, exit, retry, onBarMoving } };
};
