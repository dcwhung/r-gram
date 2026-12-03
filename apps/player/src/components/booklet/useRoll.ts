import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import type { RollLine } from '../../lyrics/rollLayout';
import {
    type RollClock,
    rollCurrent,
    rollGlide,
    rollPosition,
    type RollSource,
    smoothTime,
} from '../../lyrics/rollPosition';
import type { StageLayout } from '../../stage/layouts';
import { applyRoll, collectRollNodes } from './rollDom';

export interface RollModel {
    lines: readonly RollLine[];
    /** 每句幾時開始、幾時俾空白行結束 */
    source: Pick<RollSource, 'starts' | 'ends'>;
}

interface Live {
    playing: boolean;
    durationSec: number | null;
}

const now = () => performance.now();

/** 一格：讀播放時鐘（未更新就推前，R-039）→ 目標位置 → 跳位就滑 → 寫入畫面 */
const createStep = (
    model: RollModel,
    layout: StageLayout,
    clock: () => number,
    live: () => Live,
) => {
    let smooth = { raw: clock(), rawAt: now() };
    let last: RollClock | null = null;
    return (at: number, root: ReturnType<typeof collectRollNodes>) => {
        const { playing, durationSec } = live();
        const read = smoothTime(smooth, { raw: clock(), now: at, playing });
        smooth = read;
        const { maxTravelS } = layout.booklet.lyrics.roll;
        const target = rollPosition(read.t, model.source, durationSec, maxTravelS);
        const input = { t: read.raw, now: at, playing, target };
        last = last ? rollGlide(last, input) : { ...input, shown: target, glide: null };
        applyRoll(
            root,
            model.lines,
            { p: last.shown, current: rollCurrent(read.t, model.source) },
            layout,
        );
    };
};

/**
 * 歌詞連續捲動（T-135；CR-016）：mount 嗰下即刻排好（唔會閃），之後每格（requestAnimationFrame）跟播放時鐘。
 * 暫停時照睇（拖進度、鎖屏跳位都會滑過去），但位置冇變就乜都唔寫。播緊未、全長由 ref 讀，唔使重新開始
 */
export const useRoll = (
    root: RefObject<SVGGElement | null>,
    model: RollModel,
    layout: StageLayout,
    clock: () => number,
    live: Live,
): void => {
    const liveRef = useRef(live);
    useEffect(() => {
        liveRef.current = live;
    });
    useLayoutEffect(() => {
        const element = root.current;
        if (!element) return undefined;
        const nodes = collectRollNodes(element, model.lines.length);
        const step = createStep(model, layout, clock, () => liveRef.current);
        let frame = 0;
        const tick = (at: number) => {
            step(at, nodes);
            frame = requestAnimationFrame(tick);
        };
        tick(now());
        return () => cancelAnimationFrame(frame);
    }, [root, model, layout, clock]);
};
