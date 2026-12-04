/*
 * 碟面上下撥（同鍵盤 ↑ ↓）嘅目標（純函數；T-140；Functional Spec D162–D166；設計稿第 24 版 skipTarget()）。
 * - 下一首（step 1）：跟隊列（`nextTrack`，用戶要求）；順序、重覆一首嘅今輪最後一首 = 冇（無反應，D164；
 *   鎖屏 `next()` 照舊兜去第一首）；重覆全部 = 第一首；隨機 = 今輪下一首，今輪完 = 新一輪第一首（新一輪嘅隊列一齊回）
 * - 上一首（step −1）：播咗超過 PREVIOUS_RESTART_S，或者冇上一首 = 重頭播起（D110）；重覆兩個模式第一首 = 最後一首
 * 隊列只有播得嘅歌（D11），所以冇音檔嘅歌唔會係目標。
 */
import { PREVIOUS_RESTART_S } from '../config/limits';
import { nextTrack, previousTrack, type Queue, type Random } from './queue';

export type SkipTarget = { kind: 'track'; trackId: string } | { kind: 'restart' };

/** 1 = 下一首（向上撥、↓）；−1 = 上一首或者重頭播起（向下撥、↑） */
export type SkipStep = 1 | -1;

export interface SkipPlan {
    target: SkipTarget;
    /** 換去目標之後嘅隊列（隨機新一輪；其他 = 原本嗰個） */
    queue: Queue;
}

const isLastOfRound = (queue: Queue, currentId: string) => queue.order.at(-1) === currentId;

const nextPlan = (queue: Queue, currentId: string, random: Random): SkipPlan | null => {
    if (queue.mode === 'one' && isLastOfRound(queue, currentId)) return null;
    const move = nextTrack(queue, currentId, 'skip', random);
    return move.trackId
        ? { target: { kind: 'track', trackId: move.trackId }, queue: move.queue }
        : null;
};

const previousPlan = (queue: Queue, currentId: string, playedSec: number): SkipPlan => {
    const previousId = previousTrack(queue, currentId);
    if (playedSec > PREVIOUS_RESTART_S || !previousId)
        return { target: { kind: 'restart' }, queue };
    return { target: { kind: 'track', trackId: previousId }, queue };
};

/** 由隊列、而家嗰首、播咗幾耐（秒）計目標；null = 冇（無反應） */
export const skipTarget = (
    queue: Queue,
    currentId: string,
    step: SkipStep,
    playedSec: number,
    random: Random,
): SkipPlan | null =>
    step === 1 ? nextPlan(queue, currentId, random) : previousPlan(queue, currentId, playedSec);
