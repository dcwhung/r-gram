/*
 * 碟面上下撥（同鍵盤 ↑ ↓）嘅目標（純函數；T-140；Functional Spec D162–D166；設計稿第 24 版 skipTarget()）。
 * - 下一首（step 1）：跟隊列（`nextTrack`，用戶要求）；順序、重覆一首嘅今輪最後一首 = 冇（無反應，D164；
 *   鎖屏 `next()` 照舊兜去第一首）；重覆全部 = 第一首；隨機 = 今輪下一首，今輪完 = 新一輪第一首（新一輪嘅隊列一齊回）
 * - 上一首（step −1）：播咗超過 PREVIOUS_RESTART_S，或者冇上一首 = 重頭播起（D110）；重覆兩個模式第一首 = 最後一首
 * 隊列只有播得嘅歌（D11），所以冇音檔嘅歌唔會係目標。
 * 隨機（T-141；設計稿第 24 版補一 A）：上一首 = 歷史（啱啱播過嗰首）；冇歷史而播咗 ≤ 3 秒 = 冇（無反應）；
 * 下一首照舊隨機，而家嗰首入歷史（計劃嘅隊列已經記低）。
 */
import { PREVIOUS_RESTART_S } from '../config/limits';
import {
    backInHistory,
    nextTrack,
    previousTrack,
    type Queue,
    type Random,
    withPlayed,
} from './queue';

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
        ? {
              target: { kind: 'track', trackId: move.trackId },
              queue: withPlayed(move.queue, currentId),
          }
        : null;
};

const RESTART: SkipTarget = { kind: 'restart' };

/** 隨機：歷史；冇 = null（無反應） */
const historyPlan = (queue: Queue, currentId: string): SkipPlan | null => {
    const back = backInHistory(queue, currentId);
    return back?.trackId
        ? { target: { kind: 'track', trackId: back.trackId }, queue: back.queue }
        : null;
};

const previousPlan = (queue: Queue, currentId: string, playedSec: number): SkipPlan | null => {
    if (playedSec > PREVIOUS_RESTART_S) return { target: RESTART, queue };
    if (queue.mode === 'shuffle') return historyPlan(queue, currentId);
    const previousId = previousTrack(queue, currentId);
    return previousId
        ? { target: { kind: 'track', trackId: previousId }, queue }
        : { target: RESTART, queue };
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
