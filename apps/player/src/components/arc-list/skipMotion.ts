/*
 * 碟面上下撥嘅進度（T-140）：撥緊時每次手指郁、放手之後每格都改，唔經 React render；預覽（SkipPreview）聽住直接改畫面。
 * p = 0（啱啱開始）至 1（過咗門檻，行咗一行）；fade = 1 → 0（換歌前淡走）。
 */
import type { SkipStep, SkipTarget } from '../../playback/skipTarget';

/** 撥緊嘅方向同目標（方向一定，目標就定；隨機唔會撥一撥換另一首） */
export interface SkipDrag {
    step: SkipStep;
    target: SkipTarget;
}

export interface SkipMotion {
    readonly p: number;
    readonly fade: number;
    set(p: number, fade?: number): void;
    subscribe(listener: () => void): () => void;
}

export const createSkipMotion = (): SkipMotion => {
    const listeners = new Set<() => void>();
    const motion = {
        p: 0,
        fade: 1,
        set(p: number, fade = 1) {
            motion.p = p;
            motion.fade = fade;
            listeners.forEach((listener) => listener());
        },
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
    return motion;
};

/** 緩出（設計稿 1 − (1 − k)³） */
const easeOut = (k: number) => 1 - (1 - k) ** 3;

/**
 * 用 requestAnimationFrame 喺 ms 之內行一段（k 由 0 到 1，緩出），每格叫 step，完咗叫 done；
 * 回傳取消（歌書收埋、unmount）
 */
export const tween = (ms: number, step: (k: number) => void, done: () => void): (() => void) => {
    const start = performance.now();
    let frame = 0;
    const tick = () => {
        const k = Math.min(1, (performance.now() - start) / ms);
        step(easeOut(k));
        if (k < 1) frame = requestAnimationFrame(tick);
        else done();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
};
