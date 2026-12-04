/*
 * 播放 controller（外部 store；T-011 報告 §2.1、§2.4–2.6）：持有播放狀態（`playbackReducer`）、隊列同播放模式；
 * `subscribe`／`getSnapshot` 畀 `useSyncExternalStore`。用戶手勢經呢度同步行到引擎（`cue` 要喺手勢入面）；
 * 引擎事件（`playing`、`paused`、`ended`…）推動狀態，唔靠 Media Session 嘅 handler（T-011 ③）。
 * 落針 timer 喺呢度，唔喺畫面：出聲唔可以靠 React render、effect 或者唱臂有冇 mount。
 * 冇 DOM、冇元件；D99 嘅 3 秒要睇畫面，喺 `app/useEndedRelease`。
 */
import { leadInMs } from '../components/tonearm/armPose';
import { PREVIOUS_RESTART_S } from '../config/limits';
import { prefersReducedMotion } from '../utils/motion';
import type { AudioEngine, EngineErrorReason, EngineEvent, EngineTrack } from './audioEngine';
import { createMediaSession, type MediaSessionPort } from './mediaSession';
import {
    type ModeStorage,
    nextPlayMode,
    type PlayMode,
    readPlayMode,
    writePlayMode,
} from './playModes';
import {
    IDLE_PLAYBACK,
    type PlaybackAction,
    playbackReducer,
    type PlaybackState,
} from './playbackState';
import {
    backInHistory,
    createQueue,
    firstTrack,
    nextTrack,
    pickInRound,
    previousTrack,
    type Queue,
    refreshQueue,
    withMode,
    withPlayed,
} from './queue';
import {
    createResumeWriter,
    readResume,
    type ResumeRecord,
    type ResumeStorage,
    type ResumeWriter,
} from './resume';
import { SessionSync } from './sessionSync';
import { type SkipPlan, type SkipStep, skipTarget, type SkipTarget } from './skipTarget';

/** 一首歌原本嗰隻碟（Media Session 嘅碟名同封面） */
export interface SourceAlbum {
    readonly title: string;
    readonly artwork: readonly MediaImage[];
}

export interface SourceTrack extends EngineTrack {
    readonly title: string;
    /** 首歌原本嗰隻碟同來源唔同（Favourites 碟，T-070）先有；冇 = 用來源嘅碟名同封面 */
    readonly album?: SourceAlbum;
}

/** 一隻碟（連 Favourites 碟）：播得嘅歌（碟嘅次序）、碟名、封面（Media Session） */
export interface PlaybackSource {
    readonly albumId: string;
    readonly albumTitle: string;
    readonly tracks: readonly SourceTrack[];
    readonly artwork: readonly MediaImage[];
}

/** 隨機播放嘅真正次序（T-141；預覽用）：播過嘅歌（舊 → 新）同之後會播嘅（隨機次序） */
export interface PlaySequence {
    readonly history: readonly string[];
    readonly upcoming: readonly string[];
}

export interface PlayerSnapshot {
    readonly playback: PlaybackState;
    readonly mode: PlayMode;
    /** 隨機先有；其他模式 = null */
    readonly sequence: PlaySequence | null;
    /** 真係出緊聲（引擎 `playing` 之後，直到停、卡住、換碟）：碟只喺呢個時候轉 */
    readonly audible: boolean;
}

export interface PlaybackControllerDeps {
    engine: AudioEngine;
    random?: () => number;
    reduceMotion?: () => boolean;
    /** 畫面隱藏（鎖機）：由泊位開始都冇開場，即刻出聲（`playNow`） */
    isHidden?: () => boolean;
    /** 播放模式同續播記錄（D12）；冇畀 = 瀏覽器嘅 localStorage；null = 唔記（測試） */
    storage?: PlayerStorage | null;
    /** 鎖屏（Media Session）；冇畀 = 瀏覽器嗰個（冇就 null） */
    session?: MediaSessionPort | null;
}

export interface PlaybackController {
    subscribe(listener: () => void): () => void;
    getSnapshot(): PlayerSnapshot;
    /**
     * 用戶手勢入面同步叫：由泊位開始播（唱臂開場，唱針放低先出聲）。
     * startSec：由邊度開始（重開 app 回到上次嘅位置；冇 = 0）
     */
    start(source: PlaybackSource, trackId: string, startSec?: number): void;
    /** 本機記低嘅續播記錄（D12）；冇、壞咗、讀唔到 = null */
    saved(): ResumeRecord | null;
    /**
     * 重開 app 回到上次嘅歌（D12、D36 ①）：載入但唔出聲、唔開鎖屏、唱臂泊位；第一下 play 由記低嘅位置行完整開場。
     * 已經有歌、或者嗰首唔喺來源度 = 唔做嘢（回 false）
     */
    restore(source: PlaybackSource, record: ResumeRecord): boolean;
    /**
     * 載入嘅碟換咗歌單（Favourites 碟播緊時收藏有變，T-070）：之後嘅自動下一首、上／下一首跟新歌單；
     * 而家嗰首照播。唔係載入嘅碟 = 唔做嘢
     */
    refresh(source: PlaybackSource): void;
    pause(): void;
    /** 繼續：升針 = 即刻；MV 收埋後 = 開場；載入失敗、播完、被拒 = 由泊位重新開始（手勢入面叫） */
    resume(): void;
    toggle(): void;
    pauseFor(reason: 'mv'): void;
    /** 放低隻碟（D99）：停、放開音檔，冇歌載入 */
    release(): void;
    cycleMode(): void;
    /** 鎖屏下一首：即刻換、冇開場；冇就唔做嘢 */
    next(): void;
    /** 鎖屏上一首：播咗超過 3 秒 = 由頭（D110）；否則即刻換上一首 */
    previous(): void;
    /**
     * 碟面撥／鍵盤（T-140，D162–D166）：而家撥會去邊（只讀，唔改任何嘢）；冇歌載入、播完、冇下一首 = null。
     * 播咗幾耐用 `positionSec`（重開 app 泊位 = 記低嘅位置）
     */
    peekSkip(step: SkipStep): SkipTarget | null;
    /**
     * 照 `peekSkip` 嘅目標換（隨機唔會再抽）。播緊：換歌照播；暫停緊：換歌、0:00、照暫停（用戶 2026-12-04）；
     * 重頭播起：返 0:00，播緊照播、暫停照暫停
     */
    skip(target: SkipTarget): void;
    seek(positionSec: number): void;
    /**
     * 而家播到邊（秒，引擎嘅真位置）：歌書跟歌行用（T-082）。snapshot 嘅 positionSec 每秒先換一次（唔使每 0.25 秒
     * render 成個主頁），呢個唔通知，要用嘅元件自己定時讀。未出聲（泊位、開場、載入中）= state 嘅位置
     * （重開 app 記低嘅位置、開始位置；由頭 = 0）
     */
    readonly positionSec: number;
    /** 載入嘅碟（播完 3 秒內 `playFirst` 用） */
    readonly source: PlaybackSource | null;
}

type Timer = ReturnType<typeof setTimeout>;

/** 由邊度開始播，同已知嘅長度（未知 = null） */
interface StartPoint {
    positionSec: number;
    durationSec: number | null;
}

const FROM_THE_TOP: StartPoint = { positionSec: 0, durationSec: null };

/** 播放模式同續播記錄共用嘅本機儲存 */
export type PlayerStorage = ModeStorage & ResumeStorage;

const browserHidden = () =>
    typeof document !== 'undefined' && document.visibilityState === 'hidden';

const browserStorage = (): PlayerStorage | null => {
    try {
        return globalThis.localStorage ?? null;
    } catch {
        return null;
    }
};

class Controller implements PlaybackController {
    private snapshot: PlayerSnapshot;
    private queue: Queue;
    private landing: Timer | null = null;
    private readonly listeners = new Set<() => void>();
    source: PlaybackSource | null = null;
    private readonly engine: AudioEngine;
    private readonly random: () => number;
    private readonly reduceMotion: () => boolean;
    private readonly isHidden: () => boolean;
    private readonly storage: PlayerStorage | null;
    private readonly session: SessionSync;
    private readonly resumeWriter: ResumeWriter;
    /** 上一次 peekSkip 嘅目標同隊列（skip 照用；隊列之後變咗就唔用） */
    private peeked: { plan: SkipPlan; base: Queue } | null = null;
    /** D109：而家嗰首係自動下一首（或者跳過去嗰首），未出過聲 */
    private autoUnplayed = false;
    /** D109：今輪已經跳過一次（出咗聲先清） */
    private skipped = false;

    constructor(deps: PlaybackControllerDeps) {
        this.engine = deps.engine;
        this.random = deps.random ?? Math.random;
        this.reduceMotion = deps.reduceMotion ?? prefersReducedMotion;
        this.isHidden = deps.isHidden ?? browserHidden;
        this.storage = deps.storage === undefined ? browserStorage() : deps.storage;
        this.resumeWriter = createResumeWriter(this.storage);
        const mode = readPlayMode(this.storage);
        this.snapshot = { playback: IDLE_PLAYBACK, mode, audible: false, sequence: null };
        this.queue = createQueue([], mode, null, this.random);
        this.engine.setNext((currentId) => this.resolveNext(currentId));
        this.engine.subscribe((event) => this.onEngine(event));
        const port = deps.session === undefined ? createMediaSession() : deps.session;
        this.session = new SessionSync(port, this.engine);
        port?.bind({
            play: () => this.resume(),
            pause: () => this.pause(),
            previous: () => this.previous(),
            next: () => this.next(),
            seekTo: (positionSec) => this.seek(positionSec),
        });
    }

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    getSnapshot = (): PlayerSnapshot => this.snapshot;

    private get playback(): PlaybackState {
        return this.snapshot.playback;
    }

    start(source: PlaybackSource, trackId: string, startSec = 0): void {
        this.begin(source, trackId, { positionSec: startSec, durationSec: null });
    }

    /** 開始播（start、重新開始）；`at`：由邊度開始，同已知嘅長度（S-296：落針期間進度圈唔使跌返 0） */
    private begin(source: PlaybackSource, trackId: string, at: StartPoint): void {
        const track = this.load(source, trackId);
        if (!track) return;
        const startSec = at.positionSec;
        this.clearLanding();
        this.silence();
        this.chosenByListener();
        this.dispatch({ type: 'start', albumId: source.albumId, trackId, ...at });
        this.session.track(source, trackId);
        if (this.isHidden()) {
            this.engine.playNow(track);
            if (startSec > 0) this.engine.seek(startSec);
            return;
        }
        this.engine.cue(track, startSec);
        this.afterLeadIn(() => this.engine.land());
    }

    saved(): ResumeRecord | null {
        return readResume(this.storage);
    }

    restore(source: PlaybackSource, record: ResumeRecord): boolean {
        if (this.playback.status !== 'idle' || !this.load(source, record.trackId)) return false;
        const { trackId, positionSec, durationSec } = record;
        this.dispatch({
            type: 'restored',
            albumId: source.albumId,
            trackId,
            positionSec,
            durationSec,
        });
        return true;
    }

    /** 換來源同隊列（由 trackId 開始）；嗰首唔喺來源度 = null，乜都唔變 */
    private load(source: PlaybackSource, trackId: string): SourceTrack | null {
        const track = source.tracks.find((candidate) => candidate.id === trackId);
        if (!track) return null;
        const ids = source.tracks.map((candidate) => candidate.id);
        const { trackId: currentId } = this.playback;
        const sameDisc = currentId !== null && this.source?.albumId === source.albumId;
        this.source = source;
        // 補一 A ⑤：隨機時喺同一隻碟揀歌 = 一首播過嘅歌（入歷史）；換碟 = 由零開始
        this.queue =
            sameDisc && this.queue.mode === 'shuffle'
                ? pickInRound(refreshQueue(this.queue, ids, this.random), currentId, trackId)
                : createQueue(ids, this.snapshot.mode, trackId, this.random);
        return track;
    }

    refresh(source: PlaybackSource): void {
        if (!this.source || this.source.albumId !== source.albumId) return;
        this.source = source;
        const ids = source.tracks.map((track) => track.id);
        this.queue = refreshQueue(this.queue, ids, this.random);
    }

    pause(): void {
        this.clearLanding();
        if (this.playback.status !== 'playing') return;
        this.silence();
        this.dispatch({ type: 'pauseFor', reason: 'user' });
        this.engine.pause();
    }

    resume(): void {
        const { status, pauseReason, trackId, positionSec, durationSec } = this.playback;
        if (status === 'paused' && pauseReason === 'user') {
            // T-142：鎖屏 handler 入面第一件事係 element.play()，先至通知畫面、寫記錄
            this.engine.play();
            this.dispatch({ type: 'resumed' });
        } else if (status === 'paused' && pauseReason === 'mv') {
            // 熄咗電視之後再播：由泊位行開場，唱針放低先繼續（C8、FR-040）
            this.dispatch({ type: 'resumed' });
            this.afterLeadIn(() => this.engine.play());
        } else if (status === 'paused') this.restart(trackId, { positionSec, durationSec });
        else if (status === 'error') this.restart(trackId);
        else if (status === 'ended') this.restart(firstTrack(this.queue));
        else if (status === 'playing' && !this.snapshot.audible && !this.landing) {
            // T-142：播緊但冇聲（卡住；鎖屏顯示暫停）再㩒播放：喺手勢入面叫引擎（卡住 = 即刻重載）
            this.engine.play();
        }
    }

    toggle(): void {
        if (this.playback.status === 'playing') this.pause();
        else this.resume();
    }

    pauseFor(reason: 'mv'): void {
        const { status } = this.playback;
        if (status !== 'playing' && status !== 'paused') return;
        this.clearLanding();
        this.silence();
        this.dispatch({ type: 'pauseFor', reason });
        this.engine.pause();
    }

    /** arrow：畫面直接將佢當 callback（D99 嘅 timer），唔使再包 */
    release = (): void => {
        this.clearLanding();
        this.engine.stop();
        this.silence();
        this.dispatch({ type: 'release' });
        this.session.clear();
    };

    cycleMode(): void {
        const mode = nextPlayMode(this.snapshot.mode);
        this.queue = withMode(this.queue, mode, this.playback.trackId, this.random);
        writePlayMode(this.storage, mode);
        this.snapshot = { ...this.snapshot, mode };
        this.notify();
    }

    next(): void {
        const { trackId } = this.playback;
        if (!trackId || this.playback.status === 'idle') return;
        const move = nextTrack(this.queue, trackId, 'skip', this.random);
        this.queue = withPlayed(move.queue, trackId);
        this.skipTo(move.trackId);
    }

    /**
     * Functional Spec D110：播緊或者暫停緊，而播咗超過 PREVIOUS_RESTART_S（或者冇上一首）= 同一首由頭，
     * 唔換歌；否則上一首。播完、載入失敗時冇位置可言，照去上一首
     */
    previous(): void {
        const { trackId, status } = this.playback;
        if (!trackId || status === 'idle') return;
        const loaded = status === 'playing' || status === 'paused';
        if (this.queue.mode === 'shuffle') {
            this.previousInHistory(trackId, loaded);
            return;
        }
        const previousId = previousTrack(this.queue, trackId);
        // D166 ④（B-116）：重開 app 泊位時引擎讀 0，用記低嘅位置
        if (loaded && (this.positionSec > PREVIOUS_RESTART_S || !previousId)) {
            this.rewind();
            return;
        }
        this.skipTo(previousId);
    }

    /**
     * 隨機嘅鎖屏上一首（T-141，同撥一樣跟歷史）：播咗 > 3 秒 = 由頭；冇歷史 = 由頭（鎖屏冇「無反應」，U-33 🅰️）
     */
    private previousInHistory(trackId: string, loaded: boolean): void {
        const late = loaded && this.positionSec > PREVIOUS_RESTART_S;
        const back = late ? null : backInHistory(this.queue, trackId);
        if (!back?.trackId) {
            if (loaded) this.rewind();
            return;
        }
        this.queue = back.queue;
        this.skipTo(back.trackId);
    }

    peekSkip(step: SkipStep): SkipTarget | null {
        const { trackId, status } = this.playback;
        if (!trackId || (status !== 'playing' && status !== 'paused')) return null;
        const plan = skipTarget(this.queue, trackId, step, this.positionSec, this.random);
        this.peeked = plan ? { plan, base: this.queue } : null;
        return plan?.target ?? null;
    }

    skip(target: SkipTarget): void {
        const { status } = this.playback;
        if (status !== 'playing' && status !== 'paused') return;
        if (target.kind === 'restart') {
            this.rewind();
            return;
        }
        const peeked = this.peeked;
        if (peeked?.plan.target === target && peeked.base === this.queue)
            this.queue = peeked.plan.queue;
        this.peeked = null;
        if (status === 'playing') this.skipTo(target.trackId);
        else this.switchPaused(target.trackId);
    }

    /** 由頭（同一首）：重開 app 泊位（引擎未有 src）= 記低嘅位置改做 0；其他 = 引擎 seek */
    private rewind(): void {
        const { pauseReason, durationSec } = this.playback;
        if (pauseReason === 'restore') this.dispatch({ type: 'time', positionSec: 0, durationSec });
        else this.seek(0);
    }

    /**
     * 暫停緊換歌（用戶 2026-12-04）：0:00、冇聲。重開 app 泊位（restore）引擎唔郁，再播照由泊位行開場；
     * 用戶暫停 = 引擎換 src 停喺 0:00，再播即刻出聲
     */
    private switchPaused(trackId: string): void {
        const track = this.trackOf(trackId);
        if (!track) return;
        if (this.playback.pauseReason !== 'restore') this.engine.prepare(track);
        this.dispatch({ type: 'switched', trackId: track.id });
        this.session.track(this.source, track.id);
    }

    /**
     * W-085：引擎未出聲（重開 app 嘅泊位：引擎未有 src；由記低位置行開場）讀到 0，呢段時間用 state 嘅位置
     * （記低嘅位置、開始位置）；出咗聲就係引擎嘅真位置
     */
    get positionSec(): number {
        return this.engine.positionSec || this.playback.positionSec;
    }

    /** 鎖屏拖進度：即刻報返新位置（時間顯示跟 element 嘅 timeupdate） */
    seek(positionSec: number): void {
        this.engine.seek(positionSec);
        this.session.position();
    }

    private skipTo(trackId: string | null): void {
        const track = this.trackOf(trackId);
        if (!track) return;
        this.clearLanding();
        this.chosenByListener();
        this.engine.playNow(track);
        this.dispatch({ type: 'advanced', trackId: track.id });
        this.session.track(this.source, track.id);
    }

    /** 由泊位重新開始；`at`：被拒或者重開 app（`restore`）= 由記低嘅位置，長度照留 */
    private restart(trackId: string | null, at: StartPoint = FROM_THE_TOP): void {
        if (this.source && trackId) this.begin(this.source, trackId, at);
    }

    private trackOf(trackId: string | null): SourceTrack | null {
        return this.source?.tracks.find((track) => track.id === trackId) ?? null;
    }

    /** 引擎 ended handler 入面同步叫：隊列純函數，冇 I/O */
    private resolveNext(currentId: string): EngineTrack | null {
        const move = nextTrack(this.queue, currentId, 'auto', this.random);
        this.queue = withPlayed(move.queue, currentId);
        return this.trackOf(move.trackId);
    }

    /** 唱針放低嗰刻做 action；減少動態效果或者畫面隱藏 = 即刻 */
    private afterLeadIn(action: () => void): void {
        this.clearLanding();
        const delay = leadInMs(this.reduceMotion());
        if (delay === 0 || this.isHidden()) {
            action();
            return;
        }
        this.landing = setTimeout(() => {
            this.landing = null;
            action();
        }, delay);
    }

    /** 我哋自己停聲：同下一個 dispatch 一齊通知（唔使通知兩次） */
    private silence(): void {
        if (this.snapshot.audible) this.snapshot = { ...this.snapshot, audible: false };
    }

    private clearLanding(): void {
        if (this.landing) clearTimeout(this.landing);
        this.landing = null;
    }

    /** 出聲與否：`playing` = 有；停、卡住、播完、錯誤 = 冇（自動下一首之間嘅半秒照當有，碟唔使停一停） */
    private hear(event: EngineEvent): void {
        const audible =
            event.type === 'playing' ||
            (this.snapshot.audible && (event.type === 'time' || event.type === 'advanced'));
        if (audible === this.snapshot.audible) return;
        this.snapshot = { ...this.snapshot, audible };
        this.notify();
    }

    /** 用戶揀嘅歌（開始播、鎖屏上／下一首）：唔係自動下一首，D109 唔跳 */
    private chosenByListener(): void {
        this.autoUnplayed = false;
        this.skipped = false;
    }

    /** D109 嘅兩個 flag：自動下一首設；出咗聲就清 */
    private trackAuto(event: EngineEvent): void {
        if (event.type === 'advanced') this.autoUnplayed = true;
        else if (event.type === 'playing') this.chosenByListener();
    }

    /**
     * Functional Spec D109：畫面隱藏時自動下一首（未出過聲）載入失敗 = 同步跳去再下一首試一次（最多一次）。
     * 前景、被拒、已經跳過、冇再下一首（順序最後一首；重覆一首會返同一首）= 唔跳，照 US-004 停
     */
    private skipFailed(failedId: string, reason: EngineErrorReason): boolean {
        if (reason === 'blocked' || !this.isHidden() || !this.autoUnplayed || this.skipped)
            return false;
        const move = nextTrack(this.queue, failedId, 'auto', this.random);
        const track = move.trackId === failedId ? null : this.trackOf(move.trackId);
        if (!track) return false;
        this.queue = move.queue;
        this.skipped = true;
        this.engine.playNow(track);
        this.dispatch({ type: 'advanced', trackId: track.id });
        this.session.track(this.source, track.id);
        return true;
    }

    private onEngine(event: EngineEvent): void {
        const { status } = this.playback;
        if (status === 'idle') return;
        this.hear(event);
        this.trackAuto(event);
        this.session.onEvent(event, this.source);
        if (event.type === 'playing' && status === 'paused') this.dispatch({ type: 'resumed' });
        else if (event.type === 'paused' && !event.requested && status === 'playing') {
            // 系統暫停（電話、Siri、拔耳機）：當用戶暫停，升針；㩒唱片夾即刻續播
            this.dispatch({ type: 'pauseFor', reason: 'user' });
        } else if (event.type === 'time') {
            this.dispatch({
                type: 'time',
                positionSec: event.positionSec,
                durationSec: event.durationSec,
            });
        } else if (event.type === 'advanced')
            this.dispatch({ type: 'advanced', trackId: event.trackId });
        else if (event.type === 'ended') this.dispatch({ type: 'ended' });
        else if (event.type === 'error' && !this.skipFailed(event.trackId, event.reason)) {
            this.clearLanding();
            this.dispatch({ type: 'failed', reason: event.reason });
        }
    }

    private dispatch(action: PlaybackAction): void {
        const next = playbackReducer(this.playback, action);
        if (next === this.playback) return;
        this.snapshot = { ...this.snapshot, playback: next };
        this.resumeWriter.note(next);
        this.notify();
    }

    /** 隨機嘅歷史同之後會播嘅（預覽用）；其他模式 = null */
    private sequence(): PlaySequence | null {
        const { history, order, mode } = this.queue;
        if (mode !== 'shuffle') return null;
        const at = order.indexOf(this.playback.trackId ?? '');
        return { history, upcoming: order.slice(at + 1) };
    }

    private notify(): void {
        this.snapshot = { ...this.snapshot, sequence: this.sequence() };
        this.listeners.forEach((listener) => listener());
    }
}

export const createPlaybackController = (deps: PlaybackControllerDeps): PlaybackController =>
    new Controller(deps);
