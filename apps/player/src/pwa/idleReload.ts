/*
 * 閒置返前台重新載入（Functional Spec CR-027 D215；Technical Spec「CR-027 對技術設計的影響」）：
 * 唱片同 MV 都冇播緊（暫停都算）連續 INACTIVE_RELOAD_MS 或以上，返前台（visibilitychange、bfcache pageshow）嗰下
 * 重新載入，同重開 app 一樣（Preload、續播、有新版就換）。前台開住永遠唔會自己 reload。
 * iOS 背景唔行 timer，所以只喺返前台嗰下用時間差計。所有副作用由外面注入，方便測試。
 */
import { INACTIVE_RELOAD_MS } from '../config/limits';
import type { MvController } from '../mv/mvController';
import type { PlaybackController } from '../playback/playbackController';

/** 一樣會出聲嘅嘢（唱片、MV）：而家播緊未、狀態變就通知 */
export interface PlayingSource {
    subscribe(listener: () => void): () => void;
    isPlaying(): boolean;
}

export interface IdleReloadEnv {
    sources: readonly PlayingSource[];
    document: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;
    window: Pick<Window, 'addEventListener' | 'removeEventListener'>;
    now: () => number;
    reload: () => void;
}

/** 唱片：只有 `playing` 算播緊（暫停、播完、未揀歌、出錯都係閒置） */
export const playbackSource = (
    controller: Pick<PlaybackController, 'subscribe' | 'getSnapshot'>,
): PlayingSource => ({
    subscribe: (listener) => controller.subscribe(listener),
    isPlaying: () => controller.getSnapshot().playback.status === 'playing',
});

/** MV：電視開住而載入緊或者播緊先算（暫停、出錯、熄機中、收埋都係閒置） */
export const mvSource = (
    controller: Pick<MvController, 'subscribe' | 'getSnapshot'>,
): PlayingSource => ({
    subscribe: (listener) => controller.subscribe(listener),
    isPlaying: () => {
        const { phase, status } = controller.getSnapshot();
        return phase === 'open' && (status === 'playing' || status === 'loading');
    },
});

/** 由最後一刻有嘢播緊（或者開 app）開始計嘅閒置起點；播緊 = null */
const trackIdleSince = (env: IdleReloadEnv) => {
    const anyPlaying = () => env.sources.some((source) => source.isPlaying());
    let idleSince: number | null = anyPlaying() ? null : env.now();
    const onChange = () => {
        if (anyPlaying()) idleSince = null;
        else idleSince ??= env.now();
    };
    const unsubscribe = env.sources.map((source) => source.subscribe(onChange));
    const idleFor = () => (anyPlaying() || idleSince === null ? 0 : env.now() - idleSince);
    return { idleFor, stop: () => unsubscribe.forEach((off) => off()) };
};

/** 開始留意；回傳 cleanup */
export const startIdleReload = (env: IdleReloadEnv): (() => void) => {
    const idle = trackIdleSince(env);
    const reloadIfIdle = () => (idle.idleFor() >= INACTIVE_RELOAD_MS ? env.reload() : undefined);
    const onVisibility = () =>
        env.document.visibilityState === 'visible' ? reloadIfIdle() : undefined;
    const onPageShow = (event: PageTransitionEvent) =>
        event.persisted ? reloadIfIdle() : undefined;
    env.document.addEventListener('visibilitychange', onVisibility);
    env.window.addEventListener('pageshow', onPageShow);
    return () => {
        env.document.removeEventListener('visibilitychange', onVisibility);
        env.window.removeEventListener('pageshow', onPageShow);
        idle.stop();
    };
};
