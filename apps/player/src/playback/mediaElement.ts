/*
 * 唱片（audioEngine）同電視（videoEngine）共用嘅 media element 底層（audit A-007 方案 A）。
 * 只係純 helper：事件派發、`MEDIA_ERR_*` 對照、守世代嘅 play()、食自己嘅 pause、掛事件。
 * 兩個引擎各自保留自己嘅 phase 狀態機（priming／primed／live、落針、重試、卡住），唔用 base class。
 */

export type EngineErrorReason =
    | 'blocked' // play() 被拒（NotAllowedError）：要下一次用戶手勢
    | 'network' // MEDIA_ERR_NETWORK，或者重試用晒都未出聲
    | 'decode' // MEDIA_ERR_DECODE
    | 'unsupported'; // MEDIA_ERR_SRC_NOT_SUPPORTED（包括 404）

export interface Emitter<E> {
    subscribe(listener: (event: E) => void): () => void;
    emit(event: E): void;
}

/** listeners／subscribe／emit：按訂閱次序同步派發 */
export const createEmitter = <E>(): Emitter<E> => {
    const listeners = new Set<(event: E) => void>();
    return {
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        emit: (event) => listeners.forEach((listener) => listener(event)),
    };
};

/*
 * `MediaError.code`（HTML 標準嘅數值；唔用 `MediaError.MEDIA_ERR_*`：jsdom 同舊瀏覽器未必有呢個 global）
 */
/** 下載被中止（換 src、stop、用戶要求）：唔係檔案問題，唔理（S-243） */
const MEDIA_ERR_ABORTED = 1;
const MEDIA_ERR_NETWORK = 2;
const MEDIA_ERR_DECODE = 3;
const MEDIA_ERR_SRC_NOT_SUPPORTED = 4;

const ERROR_REASONS: Readonly<Record<number, EngineErrorReason>> = {
    [MEDIA_ERR_NETWORK]: 'network',
    [MEDIA_ERR_DECODE]: 'decode',
    [MEDIA_ERR_SRC_NOT_SUPPORTED]: 'unsupported',
};

/** `MediaError.code` → 引擎錯誤；null = 中止（唔報）；唔識嘅 code 當 unsupported */
export const errorReasonOf = (code: number): EngineErrorReason | null =>
    code === MEDIA_ERR_ABORTED ? null : (ERROR_REASONS[code] ?? 'unsupported');

const NOT_ALLOWED_ERROR = 'NotAllowedError';

/**
 * play()；只有 NotAllowedError 而且世代未變（`currentGeneration()` 同叫嗰陣一樣）先叫 onBlocked。
 * 舊 src 嘅 promise、AbortError 等（換 src 引起）一律唔理：錯誤由 error 事件報
 */
export const playGuarded = (
    element: HTMLMediaElement,
    currentGeneration: () => number,
    onBlocked: () => void,
): void => {
    const generation = currentGeneration();
    const result = element.play() as Promise<void> | undefined;
    result?.catch((error: unknown) => {
        const blocked = error instanceof Error && error.name === NOT_ALLOWED_ERROR;
        if (blocked && generation === currentGeneration()) onBlocked();
    });
};

/** 我哋為咗預備而 pause()：嗰個 pause 事件唔報 */
export interface InternalPause {
    /** pause element；播緊先記住要食走跟住嚟嘅 pause 事件 */
    pause(element: HTMLMediaElement): void;
    /** pause 事件入面叫：true = 係我哋自己嘅（已經食咗），唔好報 */
    consume(): boolean;
}

export const createInternalPause = (): InternalPause => {
    let pending = false;
    return {
        pause: (element) => {
            pending = !element.paused;
            element.pause();
        },
        consume: () => {
            const own = pending;
            pending = false;
            return own;
        },
    };
};

/** 一次過掛 element 事件（引擎一直用同一個 element，唔使拆） */
export const listenTo = (
    element: HTMLMediaElement,
    handlers: Readonly<Record<string, () => void>>,
): void => {
    Object.entries(handlers).forEach(([type, handler]) => element.addEventListener(type, handler));
};

/** 有限而且大過 0 先算知道長度 */
export const durationOf = (element: HTMLMediaElement): number | null => {
    const { duration } = element;
    return Number.isFinite(duration) && duration > 0 ? duration : null;
};
