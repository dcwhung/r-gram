import type { ComponentProps } from 'react';
import { LabelMeasureContext } from '../components/disc/labelMeasure';
import { VinylLayerWarmup } from '../components/disc/VinylLayerWarmup';
import { PreloadScreen } from '../components/flag/PreloadScreen';
import type { MvController } from '../mv/mvController';
import type { PlaybackController } from '../playback/playbackController';
import { RotateNotice } from '../components/rotate-notice/RotateNotice';
import { SquareTv } from '../components/tv/SquareTv';
import { rotateView } from '../components/rotate-notice/rotateView';
import { UpdateNotice } from '../components/update-button/UpdateNotice';
import { NO_UPDATES, type UpdatePort, useLaunchEnd, useUpdateStatus } from '../pwa/useUpdates';
import { Stage } from '../stage/Stage';
import { useNeedsPortrait } from '../stage/useNeedsPortrait';
import { backdropFor, DESK_BACKDROP, useStageBackdrop } from '../stage/useStageBackdrop';
import { useDeskFrame } from '../stage/useStageMode';
import type { StageMode } from '../stage/deviceClass';
import type { StageState } from './stageReducer';
import { useTextMeasure } from '../utils/useFontsVersion';
import { HomeScene } from './HomeScene';
import { OpenPortraitScene } from './OpenPortraitScene';
import { PlaybackNotice } from './PlaybackNotice';
import { preloadLayout, sceneLayout } from './sceneLayout';
import { SplitHome } from './SplitHome';
import type { StartupDeps } from './startup/startupDeps';
import { useBoot } from './startup/useBoot';
import { useFocusedStageMode } from './useModeFocus';
import { useTvRisen } from './useTvRisen';

interface AppProps {
    /** 開 app 載入嘅三項（瀏覽器：main.tsx 用 createBrowserStartup()；測試用假嘅） */
    startup: StartupDeps;
    /** 播放（成個 app 一個 controller、一個 `<audio>`；瀏覽器：main.tsx 建立；測試用假 element） */
    playback: PlaybackController;
    /** PWA 更新（瀏覽器：main.tsx 用 startBrowserUpdates()；冇 = 永遠冇新版） */
    updates?: UpdatePort;
    /** MV 電視（成個 app 一個 `<video>`；瀏覽器：main.tsx 建立；測試用假 element） */
    mv: MvController;
}

type SceneProps = ComponentProps<typeof SplitHome>;

/** 場景嘅頁面底色；旗未完全淡走（`flagGone` = false）之前用旗嘅黑底 */
const sceneBackdrop = (stage: Pick<StageState, 'scene' | 'overlay'>, flagGone: boolean) =>
    flagGone ? backdropFor(stage.scene, stage.overlay) : backdropFor('preload');

/**
 * 主頁用邊個舞台（CR-030 T-091f、T-166c、T-167g）：Duo 打開・橫（夠闊嘅打橫）= 兩屏；Duo 打開・直 = 機蓋 + 唱盤
 *（OpenPortraitScene，1080 × 1546）；Duo 闔上・直 = 手機嘅場景用 DUO_PANE 版面（覆蓋層同手機一樣，只係按舞台比例排位）；
 * 其他 = 手機。
 * 狀態（播放、MV、歌書、歌單…）全部喺 App 嘅 useBoot：轉機只換畫面，`<audio>`、`<video>` 嘅引擎唔會重建
 */
const HomeStage = ({ mode, ...scene }: SceneProps & { mode: StageMode }) => {
    if (mode === 'split') return <SplitHome {...scene} />;
    if (mode === 'openPortrait') return <OpenPortraitScene {...scene} />;
    // HomeView：同一個 HomeScene（轉模式唔重建），電視換正面控制板款（CR-031 D229）
    const TvLayer = mode === 'square' ? SquareTv : undefined;
    return <HomeScene layout={sceneLayout(mode)} TvLayer={TvLayer} {...scene} />;
};

/**
 * 舞台 + 場景：Preload（旗幟、真實載入進度，T-034）→ 主頁。Preload 淡出期間主頁已經喺下面。
 * 歌書（T-072）喺主頁入面；MV 電視（T-060）喺主頁上面。
 * PWA（T-039、S-197、T-109）：Preload 期間搵到新版就自動換；主頁出咗之後有新版，右上版本號變成更新掣
 *（另外有讀屏通知）；手機打橫用「請打直」蓋住舞台；夠闊嘅打橫用 Duo 打開・橫舞台（T-091f）；
 * Duo 闔上・直用 1080 × 1552 舞台（T-166c）；Duo 打開・直用 1080 × 1546 舞台（T-167g）；HomeView 範圍
 *（520–568 × 520–568，連闊略大過高）用 1080 × 1080 舞台，唔出「請打直」（T-093g；CR-031 D223）。
 * 電腦（Duo 打開・橫 + 滑鼠／觸控板）：同一個舞台加機身同枱面（CR-033；Stage `desk`），版面、操作一樣。
 */
export const App = ({ startup, playback, updates = NO_UPDATES, mv }: AppProps) => {
    const { home, preload } = useBoot(startup, playback, mv);
    // 字體載入完會換新嘅量字函數，左上資訊同碟面圓標嘅字用真字體重新 fit（W-017、T-158）
    const measure = useTextMeasure();
    // 電腦機身（CR-033）：機身外面一直係枱面（D240、D244）
    const desk = useDeskFrame();
    // 旗未完全淡走之前，安全區外面都保持旗嘅黑底
    useStageBackdrop(desk ? DESK_BACKDROP : sceneBackdrop(home.stage, preload.exit === 'gone'));
    const needsPortrait = useNeedsPortrait();
    // 轉舞台（拉視窗、轉機）：被拆走嘅 focus 交去新舞台同一粒掣（B-167）
    const mode = useFocusedStageMode();
    const tvRisen = useTvRisen(mode, home.tv !== null);
    const { view, handlers } = home;
    useLaunchEnd(updates, home.stage.scene !== 'preload');
    // D95：Preload 期間（連旗淡出中）唔出版本掣、唔通知；旗完全淡走先出
    const waiting = useUpdateStatus(updates) === 'waiting' && preload.exit === 'gone';
    return (
        <LabelMeasureContext.Provider value={measure}>
            <Stage covered={needsPortrait} mode={mode} desk={desk}>
                {/*
                 * S-313：預先砌兩款黑膠嘅靜止層，第一次轉碟唔會頓。旗淡走先開始（瀏覽器有空先做）：
                 * Preload 期間旗佔住主線，有空嘅時間正正係 Preload 收尾，喺嗰度砌會拖慢 Preload 完成
                 */}
                {preload.exit === 'gone' ? <VinylLayerWarmup layout={sceneLayout(mode)} /> : null}
                {home.stage.scene !== 'preload' && view && handlers ? (
                    <HomeStage
                        mode={mode}
                        view={view}
                        handlers={handlers}
                        measure={measure}
                        update={waiting ? { onApply: updates.applyNow } : null}
                        tv={home.tv}
                        tvHandlers={home.tvHandlers}
                        tvRisen={tvRisen}
                        clock={home.clock}
                    />
                ) : null}
                {preload.exit === 'gone' ? null : (
                    <PreloadScreen status={preload} preload={preloadLayout(mode)} />
                )}
            </Stage>
            {/* 打橫時舞台蓋住，唔通知（唔好打斷「請打直」） */}
            <UpdateNotice waiting={waiting && !needsPortrait} />
            <PlaybackNotice failedTitle={view?.failed ? (view.track?.title ?? null) : null} />
            {needsPortrait ? <RotateNotice view={rotateView(home.view)} /> : null}
        </LabelMeasureContext.Provider>
    );
};
