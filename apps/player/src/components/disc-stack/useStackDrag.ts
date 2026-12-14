/*
 * 字母盤開住時拖碟疊嘅 pointer 手勢（CR-032 D233–D235；設計稿第 30 版 stackDrag）：
 * - 郁過 knob.turnThresholdPx 先當拖（之前放手 = 輕㩒）；拖緊：碟疊位置跟手指圍住弧心嘅角度（stackDrag.moveStack），
 *   寫入共用嘅 liveTurn（碟疊、旋鈕指針即時跟），最近嗰隻碟變就報（onTurn）；鬆手 = liveTurn 清返（沿弧線吸附）
 * - 輕㩒鄰碟 = 轉去嗰隻（onTurn）；輕㩒轉盤上嗰隻冇反應；兩樣都唔收字母盤（感應範圍屬字母盤，D235）
 * - 開始拖先 pointer capture；pointercancel、冇咗 capture、字母盤收埋 = 放棄（吸附，唔轉）。只跟㩒落嗰個 pointer
 * - onGrab：㩒住期間外面唔好改刻度格數（同旋鈕 W-079）
 */
import { type PointerEvent, type RefObject, useEffect, useState } from 'react';
import { useLatest } from '../../hooks/useLatest';
import { orbitCentre, orbitPivot } from '../../stage/geometry';
import type { Point, StageLayout } from '../../stage/layouts';
import { hitCircle, MAIN_BUTTON, movedBeyond, pointerAngle, pointOf } from '../../utils/pointer';
import type { LiveTurn } from './liveTurn';
import { moveStack, pivotOnScreen, slotAngle, type StackDrag } from './stackDrag';

/** 感應圓上面記住係第幾隻碟嘅屬性 */
export const STACK_INDEX = 'data-index';

export interface StackDragOptions {
    layout: StageLayout;
    /** 刻度格數（唔包收埋嘅 ♥ 碟） */
    positions: number;
    current: number;
    /** 字母盤開住 */
    open: boolean;
    /** 碟疊嘅小數位置：同旋鈕共用（碟疊、旋鈕指針讀） */
    liveTurn?: LiveTurn;
    /** 最近嗰隻碟變咗（拖）、或者㩒咗鄰碟 */
    onTurn: (position: number) => void;
    /** 㩒住碟疊（true）／放手、放棄（false） */
    onGrab?: (grabbing: boolean) => void;
}

interface Gesture {
    pointerId: number;
    /** 㩒落嗰隻碟 */
    index: number;
    start: Point;
    /** 弧心喺螢幕上嘅位置 */
    pivot: Point;
    drag: StackDrag;
    /** 上一次報咗邊隻 */
    reported: number;
    moved: boolean;
}

type Latest = RefObject<StackDragOptions>;

/** 㩒落嘅感應圓係第幾隻碟；唔係感應圓 = null */
const pressedIndex = (target: EventTarget): number | null => {
    const value = target instanceof Element ? target.getAttribute(STACK_INDEX) : null;
    return value === null ? null : Number(value);
};

/** 㩒落：主掣、喺感應圓上面先開始；用嗰個圓量弧心喺螢幕上嘅位置 */
const grab = (event: PointerEvent<Element>, options: StackDragOptions): Gesture | null => {
    const index = pressedIndex(event.target);
    if (event.button !== MAIN_BUTTON || index === null) return null;
    const { layout, current } = options;
    const centre = orbitCentre(layout, slotAngle(layout, index - current));
    const stage = { centre, r: layout.disc.r * layout.orbit.scale };
    const pivot = pivotOnScreen(hitCircle(event.target as Element), stage, orbitPivot(layout));
    const start = pointOf(event);
    const drag = { position: current, lastDeg: pointerAngle(pivot, start) };
    return {
        pointerId: event.pointerId,
        index,
        start,
        pivot,
        drag,
        reported: current,
        moved: false,
    };
};

/** 拖：郁過門檻先開始；碟疊位置跟手指，最近嗰隻變咗先報 */
const follow = (gesture: Gesture, event: PointerEvent<Element>, latest: Latest) => {
    const { layout, positions, liveTurn, onTurn } = latest.current;
    const point = pointOf(event);
    if (!gesture.moved && !movedBeyond(gesture.start, point, layout.knob.turnThresholdPx)) return;
    if (!gesture.moved) event.currentTarget.setPointerCapture?.(event.pointerId);
    gesture.moved = true;
    const deg = pointerAngle(gesture.pivot, point);
    gesture.drag = moveStack(gesture.drag, deg, layout.orbit.stepDeg, positions - 1);
    liveTurn?.write(gesture.drag.position);
    const nearest = Math.round(gesture.drag.position);
    if (nearest === gesture.reported) return;
    gesture.reported = nearest;
    onTurn(nearest);
};

/** 完咗：碟疊吸附、唔再㩒住；輕㩒鄰碟（tapped、冇拖過）先轉去嗰隻 */
const finish = (gesture: Gesture, { current: options }: Latest, tapped: boolean) => {
    options.liveTurn?.write(null);
    options.onGrab?.(false);
    if (tapped && !gesture.moved && gesture.index !== options.current)
        options.onTurn(gesture.index);
};

/** 字母盤收埋（或者感應範圍拎走）嗰刻拖緊：放棄 */
const useLetGoWhenClosed = (open: boolean, drop: () => void) => {
    const dropLatest = useLatest(drop);
    useEffect(() => {
        if (!open) dropLatest.current();
    }, [open, dropLatest]);
    useEffect(() => () => dropLatest.current(), [dropLatest]);
};

type GestureRef = RefObject<Gesture | null>;

/** 呢個 pointer 係㩒落碟疊嗰個：回傳佢嘅手勢；唔係 = null */
const ownedBy = (gestureRef: GestureRef, event: PointerEvent) =>
    gestureRef.current?.pointerId === event.pointerId ? gestureRef.current : null;

/** pointer handler：㩒落、拖、放手（`end(true)`）、放棄（`end(false)`） */
const pointerHandlers = (
    gestureRef: GestureRef,
    latest: Latest,
    end: (tapped: boolean) => void,
) => {
    const cancel = (event: PointerEvent) => {
        if (ownedBy(gestureRef, event)) end(false);
    };
    // C-006：手指㩒落時瀏覽器將 capture 交畀㩒中嘅圓；開始拖搬去 <g>，圓嘅 lostpointercapture 冒泡上嚟唔算放棄
    // （同 components/scroll/useDragScroll）
    const lost = (event: PointerEvent) => {
        if (event.target === event.currentTarget) cancel(event);
    };
    return {
        onPointerDown: (event: PointerEvent<Element>) => {
            if (gestureRef.current) return;
            gestureRef.current = grab(event, latest.current);
            if (gestureRef.current) latest.current.onGrab?.(true);
        },
        onPointerMove: (event: PointerEvent<Element>) => {
            const gesture = ownedBy(gestureRef, event);
            if (gesture) follow(gesture, event, latest);
        },
        onPointerUp: (event: PointerEvent) => {
            if (ownedBy(gestureRef, event)) end(true);
        },
        onPointerCancel: cancel,
        onLostPointerCapture: lost,
    };
};

/**
 * 一個感應範圍一份手勢狀態（喺 closure 入面：每次手指郁唔 render）；每次 render 用最新嘅設定砌 handler
 *（同 useDiscSwipe 一樣）
 */
const createStackDrag = () => {
    const gestureRef: GestureRef = { current: null };
    return (options: StackDragOptions) => {
        const latest: Latest = { current: options };
        const end = (tapped: boolean) => {
            const done = gestureRef.current;
            gestureRef.current = null;
            if (done) finish(done, latest, tapped);
        };
        return { drop: () => end(false), handlers: pointerHandlers(gestureRef, latest, end) };
    };
};

/** 碟疊感應範圍（StackHit 嘅 `<g>`）嘅 pointer handler */
export const useStackDrag = (options: StackDragOptions) => {
    const [dragFor] = useState(createStackDrag);
    const { drop, handlers } = dragFor(options);
    useLetGoWhenClosed(options.open, drop);
    return handlers;
};
