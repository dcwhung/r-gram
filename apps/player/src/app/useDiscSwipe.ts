import { type PointerEvent, useState } from 'react';
import type { SkipStep, SkipTarget } from '../playback/skipTarget';
import type { SkipLayout } from '../stage/layouts';
import { MAIN_BUTTON } from '../utils/pointer';
import { swipePassed, swipeProgress, swipeStarted, swipeStep } from './discSwipe';

export interface SwipeCallbacks {
    /** 方向定咗（或者反轉咗）：回目標；null = 冇（無反應，乜都唔出） */
    onAim: (step: SkipStep) => SkipTarget | null;
    /** 撥嘅程度（0–1）：每次手指郁 */
    onMove: (p: number) => void;
    /**
     * 放手：commit = 換（過咗門檻或者快撥）；false = 彈返。target = 手勢記住嘅目標（review W-087：
     * 快撥放手時 React 未必 render 咗，唔好靠 render 時嘅 state）
     */
    onRelease: (commit: boolean, target: SkipTarget) => void;
}

interface Gesture {
    id: number | null;
    y: number;
    at: number;
    moved: boolean;
    step: SkipStep | null;
    target: SkipTarget | null;
    /** 撥過嘅下一個 click 唔當輕㩒 */
    swallow: boolean;
}

const IDLE: Gesture = {
    id: null,
    y: 0,
    at: 0,
    moved: false,
    step: null,
    target: null,
    swallow: false,
};

/** 方向第一次定、或者反轉：重新問目標（方向一定，目標就定） */
const aim = (gesture: Gesture, dy: number, onAim: SwipeCallbacks['onAim']) => {
    const step = swipeStep(dy);
    if (step === gesture.step) return;
    gesture.step = step;
    gesture.target = onAim(step);
};

/** 手勢狀態（每次手指郁直接改，唔 render） */
type GestureRef = { current: Gesture };

const press = (gesture: GestureRef, enabled: boolean) => (event: PointerEvent) => {
    gesture.current = { ...IDLE };
    if (!enabled || event.button !== MAIN_BUTTON) return;
    gesture.current = { ...IDLE, id: event.pointerId, y: event.clientY, at: performance.now() };
};

const move =
    (gesture: GestureRef, skip: SkipLayout, callbacks: SwipeCallbacks) => (event: PointerEvent) => {
        const state = gesture.current;
        const dy = event.clientY - state.y;
        if (event.pointerId !== state.id || (!state.moved && !swipeStarted(dy, skip))) return;
        if (!state.moved) event.currentTarget.setPointerCapture?.(event.pointerId);
        state.moved = true;
        aim(state, dy, callbacks.onAim);
        if (state.target) callbacks.onMove(swipeProgress(dy, skip));
    };

/** 放手（cancelled = pointercancel：彈返）；撥過就吞下一個 click，冇目標嗰下都係 */
const release =
    (gesture: GestureRef, skip: SkipLayout, callbacks: SwipeCallbacks, cancelled: boolean) =>
    (event: PointerEvent) => {
        const state = gesture.current;
        if (event.pointerId !== state.id) return;
        state.id = null;
        if (!state.moved) return;
        state.swallow = true;
        if (!state.target) return;
        const passed = swipePassed(event.clientY - state.y, performance.now() - state.at, skip);
        callbacks.onRelease(!cancelled && passed, state.target);
    };

/** 一個碟面一份手勢狀態；每次 render 用最新嘅設定砌 handler */
const createSwipe = () => {
    const gesture: GestureRef = { current: { ...IDLE } };
    return (enabled: boolean, skip: SkipLayout, callbacks: SwipeCallbacks) => ({
        onPointerDown: press(gesture, enabled),
        onPointerMove: move(gesture, skip, callbacks),
        onPointerUp: release(gesture, skip, callbacks, false),
        onPointerCancel: release(gesture, skip, callbacks, true),
        /** 撥過之後嗰下 click：回 true = 吞咗（唔開歌單） */
        takeClick: (): boolean => {
            const swallowed = gesture.current.swallow;
            gesture.current.swallow = false;
            return swallowed;
        },
    });
};

/**
 * 碟面上下撥（T-140；Functional Spec D162；設計稿第 24 版撥嘅 pointer 處理）：郁過 startPx 先當撥（之前放手 =
 * 輕㩒，照舊開歌單），之後捉住 pointer；放手判斷換唔換。撥過（連冇目標嗰下）之後嘅 click 唔當輕㩒（`takeClick`）。
 * 手勢狀態喺 createSwipe 入面：每次手指郁唔 render
 */
export const useDiscSwipe = (enabled: boolean, skip: SkipLayout, callbacks: SwipeCallbacks) => {
    const [handlersFor] = useState(createSwipe);
    return handlersFor(enabled, skip, callbacks);
};
