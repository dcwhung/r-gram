import { type AnimationEvent, useEffect, useState } from 'react';
import type { TvView } from '../../app/tvView';

/**
 * veil：淨係模糊層（機身未畫）；waiting：喺起點（第 0 格）等；rising：升緊；risen：升完（除合成層）；
 * resumed：轉機後重新 mount，一出就升完，開場動畫全部唔行（S-866）
 */
export type TvRise = 'veil' | 'waiting' | 'rising' | 'risen' | 'resumed';

/** 機身升起嘅 keyframes 名（tv.css `@keyframes tv-rise`） */
const RISE_ANIMATION = 'tv-rise';

/** 自動行嘅階段：下一個階段同要等幾多格 */
const AUTO_STEPS: Partial<Record<TvRise, { next: TvRise; frames: number }>> = {
    veil: { next: 'waiting', frames: 1 },
    waiting: { next: 'rising', frames: 2 },
};

/** 等 `count` 格先叫 `done`；回傳取消 */
const afterFrames = (count: number, done: () => void): (() => void) => {
    let left = count;
    const tick = () => {
        left -= 1;
        if (left > 0) frame = requestAnimationFrame(tick);
        else done();
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
};

/**
 * 電視 mount 時嘅次序（U-34 S8、U-34 重驗、效能報告 T-150 §2.2）：
 * 1. veil：㩒觀看 MV 嗰格淨係畫模糊層（輕），模糊層即刻開始淡入，唔使等機身嘅濾鏡畫好先有反應；
 * 2. waiting：下一格先畫機身，喺起點等兩格（畫好、raster 好），否則頭幾格要即場 raster 嘅濾鏡會跌格，
 *    加埋回彈 easing 睇落似「彈出嚟」；
 * 3. rising：開始升；升完（機身自己嘅 animationend）就 risen，除合成層。
 * `initialRisen`：一開始已經 risen（Duo 轉機時重新 mount，S-866）
 */
export const useTvRise = (initialRisen = false) => {
    // 轉機時電視已經開住（S-866）：唔再行一次升起
    const [rise, setRise] = useState<TvRise>(initialRisen ? 'resumed' : 'veil');
    useEffect(() => {
        const step = AUTO_STEPS[rise];
        return step ? afterFrames(step.frames, () => setRise(step.next)) : undefined;
    }, [rise]);
    // animationend 會由天線、螢幕冒上嚟：只認機身自己嘅升起
    const onAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget || event.animationName !== RISE_ANIMATION) return;
        setRise('risen');
    };
    return { rise, onAnimationEnd };
};

const OPEN_CLASS: Record<TvRise, string> = {
    veil: 'tv tv--veil',
    waiting: 'tv tv--waiting',
    rising: 'tv tv--open',
    risen: 'tv tv--open tv--risen',
    resumed: 'tv tv--open tv--risen tv--resumed',
};

/** 電視 root 嘅 class：熄機優先；開住就跟升起階段（tv.css 嘅 tv--veil／tv--waiting／tv--open／tv--risen） */
export const tvClassName = (phase: TvView['phase'], rise: TvRise): string =>
    phase === 'closing' ? 'tv tv--closing' : OPEN_CLASS[rise];
