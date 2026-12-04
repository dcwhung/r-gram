import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { createSkipMotion, type SkipDrag, tween } from '../components/arc-list/skipMotion';
import { MOTION } from '../config/motion';
import type { SkipStep, SkipTarget } from '../playback/skipTarget';
import type { StageLayout } from '../stage/layouts';
import { prefersReducedMotion } from '../utils/motion';
import { useDiscSwipe } from './useDiscSwipe';

/** 鍵盤後備（D165）：↑ = 上一首／重頭播起、↓ = 下一首（同弧線歌單方向一樣） */
const KEY_STEPS: Readonly<Record<string, SkipStep>> = { ArrowUp: -1, ArrowDown: 1 };

interface SkipOptions {
    layout: StageLayout;
    canSkip: boolean;
    /** 播緊（唱針放低）：換咗之後唱針輕輕升起再放低 */
    playing: boolean;
    onPeek?: (step: SkipStep) => SkipTarget | null;
    onSkip?: (target: SkipTarget) => void;
}

/** 換歌之後唱針升起再放低（skipNeedleLiftMs）；減少動態效果冇 */
const useNeedleLift = () => {
    const [lifted, setLifted] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => clearTimeout(timer.current ?? undefined), []);
    const lift = () => {
        if (prefersReducedMotion()) return;
        clearTimeout(timer.current ?? undefined);
        setLifted(true);
        timer.current = setTimeout(() => setLifted(false), MOTION.scene.skipNeedleLiftMs);
    };
    return { lifted, lift };
};

/** 放手：換 = 行埋（skipSettleMs）→ 淡走（skipFadeMs）→ done；唔換 = 彈返；減少動態效果即時 */
const useSettle = (motion: ReturnType<typeof createSkipMotion>) => {
    const cancel = useRef<(() => void) | null>(null);
    useEffect(() => () => cancel.current?.(), []);
    return (commit: boolean, done: () => void) => {
        if (prefersReducedMotion()) {
            done();
            return;
        }
        const from = motion.p;
        const to = commit ? 1 : 0;
        const { skipSettleMs, skipFadeMs } = MOTION.scene;
        const fadeOut = () => {
            cancel.current = tween(skipFadeMs, (k) => motion.set(1, 1 - k), done);
        };
        cancel.current = tween(
            skipSettleMs,
            (k) => motion.set(from + (to - from) * k),
            commit ? fadeOut : done,
        );
    };
};

/** 鍵盤後備：↑ ↓ 即刻換（冇預覽）；做咗就回 true（其他鍵交返畀碟面嘅 pressable） */
const keyHandler =
    (canSkip: boolean, onPeek: SkipOptions['onPeek'], go: (target: SkipTarget) => void) =>
    (event: KeyboardEvent): boolean => {
        const step = KEY_STEPS[event.key];
        if (!canSkip || step === undefined) return false;
        event.preventDefault();
        const target = onPeek?.(step) ?? null;
        if (target) go(target);
        return true;
    };

/** 撥緊嘅方向同目標（state：方向變先 render）同撥嘅程度（motion：唔 render） */
const useDrag = () => {
    const [motion] = useState(createSkipMotion);
    const [drag, setDrag] = useState<SkipDrag | null>(null);
    const [settling, setSettling] = useState(false);
    return { motion, drag, setDrag, settling, setSettling };
};

/**
 * 碟面上下撥（T-140；Functional Spec D162–D165；設計稿第 24 版 B2）：手勢（useDiscSwipe）→ 預覽（方向同目標喺 state，
 * 撥嘅程度喺 motion，唔逐格 render）→ 放手行埋／彈返 → `onSkip`；鍵盤 ↑ ↓；換咗之後唱針升起再放低。
 * 放手之後到換完先可以再撥
 */
export const useSkip = ({ layout, canSkip, playing, onPeek, onSkip }: SkipOptions) => {
    const { motion, drag, setDrag, settling, setSettling } = useDrag();
    const needle = useNeedleLift();
    const settle = useSettle(motion);
    const go = (target: SkipTarget) => {
        onSkip?.(target);
        if (playing) needle.lift();
    };
    // 換去手勢記住嘅目標（W-087：唔用 render 時嘅 drag，快撥放手時佢可能未更新）
    const finish = (commit: boolean, target: SkipTarget) => () => {
        if (commit) go(target);
        setDrag(null);
        setSettling(false);
        motion.set(0);
    };
    const swipe = useDiscSwipe(canSkip && !settling && Boolean(onPeek), layout.skip, {
        onAim: (step) => {
            const target = onPeek?.(step) ?? null;
            setDrag(target ? { step, target } : null);
            motion.set(0);
            return target;
        },
        onMove: (p) => motion.set(p),
        onRelease: (commit, target) => {
            setSettling(true);
            settle(commit, finish(commit, target));
        },
    });
    const onKeyDown = keyHandler(canSkip, onPeek, go);
    return { swipe, onKeyDown, drag, motion, needleLifted: needle.lifted };
};
