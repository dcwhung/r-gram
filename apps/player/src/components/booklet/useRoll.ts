import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import type { RollItem } from '../../lyrics/rollLayout';
import {
    nextStopTime,
    type RollClock,
    rollCurrent,
    rollGlide,
    rollPosition,
    type RollSource,
    type SmoothClock,
    smoothTime,
} from '../../lyrics/rollPosition';
import type { StageLayout } from '../../stage/layouts';
import { applyRoll, collectRollNodes } from './rollDom';
import { MS_PER_SECOND } from '../../config/units';

export interface RollModel {
    /** 每句（空白格都算一項）嘅分列同格 */
    items: readonly RollItem[];
    /** 每項嘅時間同佔幾格 */
    source: RollSource;
}

interface Live {
    playing: boolean;
    durationSec: number | null;
    /** 減少動態效果：唔捲，每個有時間嘅行即時跳過去（唔滑） */
    reduced: boolean;
    /** 播放 store 嘅位置（一秒一格；鎖屏跳位、換歌即刻變）：變咗 = 行一格（暫停時冇每格睇，W-086） */
    positionSec: number;
}

/** 行完一格之後：下一格畫面、過幾多毫秒再行（減少動態效果等下一個有時間嘅格）、唔使再行 */
type RollNext = 'frame' | number | null;

const now = () => performance.now();

/** Technical Spec CR-016：滑緊、或者播緊（冇減少動態效果）先排 rAF；暫停 = 唔排；減少動態效果 = 下一站嗰刻 */
const nextAfter = (live: Live, gliding: boolean, t: number, source: RollSource): RollNext => {
    if (gliding || (live.playing && !live.reduced)) return 'frame';
    if (!live.playing) return null;
    const stop = nextStopTime(t, source);
    return stop === null ? null : (stop - t) * MS_PER_SECOND;
};

/** 一格：讀播放時鐘（未更新就推前，R-039）→ 目標位置 → 跳位就滑 → 寫入畫面 → 幾時再行 */
const createStep = (
    model: RollModel,
    layout: StageLayout,
    clock: () => number,
    live: () => Live,
) => {
    const raw = clock();
    let smooth: SmoothClock = { raw, rawAt: now(), playing: false, moved: false, t: raw };
    let last: RollClock | null = null;
    return (at: number, root: ReturnType<typeof collectRollNodes>): RollNext => {
        const current = live();
        const { playing, durationSec, reduced } = current;
        const read = smoothTime(smooth, { raw: clock(), now: at, playing: playing && !reduced });
        smooth = read;
        const { maxTravelS } = layout.booklet.lyrics.roll;
        const target = rollPosition(read.t, model.source, durationSec, maxTravelS, reduced);
        const input = { t: read.raw, now: at, playing, target };
        last = last && !reduced ? rollGlide(last, input) : { ...input, shown: target, glide: null };
        const frame = { p: last.shown, current: rollCurrent(read.t, model.source) };
        applyRoll(root, model.items, frame, layout);
        return nextAfter(current, last.glide !== null, read.t, model.source);
    };
};

/** 排下一格（rAF 或者計時器）；每次行之前、收埋時清走排咗嘅 */
const createLoop = (step: (at: number) => RollNext) => {
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
    };
    // 時間一律用 performance.now()（同滑動開始嗰刻同一個鐘）
    const run = () => {
        stop();
        const next = step(now());
        if (next === 'frame') frame = requestAnimationFrame(run);
        else if (next !== null) timer = setTimeout(run, next);
    };
    return { wake: run, stop };
};

/**
 * 歌詞連續捲動（T-135；CR-016）：mount 嗰下即刻排好（唔會閃）。播緊（冇減少動態效果）或者跳位滑緊先每格
 * （requestAnimationFrame）跟播放時鐘；暫停 = 唔排，播放位置、播緊未、全長變咗先行一格（鎖屏跳位就滑到完）；
 * 減少動態效果播緊 = 下一個有時間嘅格嗰刻先行（W-086）。歌書收埋 = 取消。播緊未等由 ref 讀，唔使重新開始
 */
export const useRoll = (
    root: RefObject<SVGGElement | null>,
    model: RollModel,
    layout: StageLayout,
    clock: () => number,
    live: Live,
): void => {
    const liveRef = useRef(live);
    const wake = useRef<() => void>(() => undefined);
    // layout effect（唔係 effect）：下面重新開始時讀到嘅係呢次 render 嘅值
    useLayoutEffect(() => {
        liveRef.current = live;
    });
    useLayoutEffect(() => {
        const element = root.current;
        if (!element) return undefined;
        const nodes = collectRollNodes(element, model.items);
        const step = createStep(model, layout, clock, () => liveRef.current);
        const loop = createLoop((at) => step(at, nodes));
        wake.current = loop.wake;
        loop.wake();
        return loop.stop;
    }, [root, model, layout, clock]);
    const { playing, reduced, durationSec, positionSec } = live;
    useEffect(() => {
        wake.current();
    }, [playing, reduced, durationSec, positionSec]);
};
