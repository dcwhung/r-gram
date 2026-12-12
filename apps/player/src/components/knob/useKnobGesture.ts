/*
 * 旋鈕嘅 pointer 手勢（Functional Spec D131、D132；設計稿第 21 版補二 knobDrag、endKnob）：
 * - 輕㩒（冇㩒夠 dialHoldMs、冇郁夠 turnThresholdPx）= 開／收字母盤（收 = 留喺指住嗰隻碟）
 * - 㩒住夠 dialHoldMs = 開（未開先開）；冇擰就鬆手：字母盤留住
 * - 郁過 turnThresholdPx = 開始擰（未開即刻開）：指針連續跟手指（`liveDeg`，冇過場），夾喺刻度頭尾；
 *   最近嗰隻碟變就報（碟疊、碟名跟住變）；鬆手 = 指針吸附最近嗰隻碟（有過場），字母盤留住
 * - 字母盤開住時喺字母盤圓（DialHit；CR-013 D140、設計稿第 22 版 dialHit、補二成個圓）㩒落：拖 = 同上面一樣擰
 *   （角度照計旋鈕中心）；冇「㩒住開」，輕㩒、㩒住鬆手都冇反應（唔收、唔跳）
 * pointer capture：手指離開旋鈕都照擰；冇咗 capture、pointercancel = 當擰完（吸附），唔開唔收。
 * 只跟㩒落嗰個 pointer（S-150）。
 */
import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { MOTION } from '../../config/motion';
import { scaleAngle } from '../../stage/geometry';
import type { Point } from '../../stage/layouts';
import {
    distanceBetween,
    hitCircle,
    MAIN_BUTTON,
    movedBeyond,
    pointerAngle,
    pointOf,
} from '../../utils/pointer';
import { isOnDialHit } from './dialParts';
import { type KnobTurn, moveTurn, nearestIndex, startTurn, type TurnRange } from './knobTurn';
import type { KnobTurnOptions } from './knobTurnOptions';

/** 旋鈕喺螢幕上嘅圓心同死區半徑（px）：由感應圈量 */
interface KnobOnScreen {
    centre: Point;
    deadPx: number;
}

interface Drag {
    /** 開始呢個手勢嘅 pointer：其他 pointer（第二隻手指）唔理（S-150） */
    pointerId: number;
    knob: KnobOnScreen;
    range: TurnRange;
    turn: KnobTurn;
    /** 上一次報咗邊格（冇變就唔再報） */
    reported: number;
    /** 㩒落嘅位置（CSS px）：郁過 turnThresholdPx 就當開始擰 */
    start: Point;
    /** 㩒住夠時間 */
    held: boolean;
    /** 郁過門檻（開始擰） */
    moved: boolean;
    /** 呢個手勢開咗字母盤（唔使等外面 re-render 先知） */
    opened: boolean;
    /** 喺字母盤圓㩒落（唔係旋鈕本身）：冇㩒住開、冇輕㩒開收 */
    fromRing: boolean;
}

type Latest = RefObject<KnobTurnOptions>;
type DragRef = RefObject<Drag | null>;

const measure = (hit: Element | null, deadZone: number): KnobOnScreen | null => {
    if (!hit) return null;
    const { centre, radius } = hitCircle(hit);
    return { centre, deadPx: radius * deadZone };
};

/** pointer 喺旋鈕中心嘅角度；太近中心 = null（角度會亂跳） */
const angleOf = (knob: KnobOnScreen, event: PointerEvent) => {
    const point = pointOf(event);
    return distanceBetween(knob.centre, point) < knob.deadPx
        ? null
        : pointerAngle(knob.centre, point);
};

/** 刻度由第一隻碟去最後一格（♥；冇收藏時最後一隻真碟，D141）嘅角度 */
export const rangeOf = ({ layout, positions }: KnobTurnOptions): TurnRange => ({
    fromDeg: scaleAngle(layout, 0, positions),
    toDeg: scaleAngle(layout, Math.max(0, positions - 1), positions),
});

/** 㩒落：主掣先開始；記低 pointerId，攞 pointer capture */
const grab = (event: PointerEvent<SVGGElement>, hit: Element | null, options: KnobTurnOptions) => {
    if (event.button !== MAIN_BUTTON) return null;
    const knob = measure(hit, options.layout.knob.turnDeadZone);
    if (!knob) return null;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const { layout, current, positions } = options;
    const start = startTurn(scaleAngle(layout, current, positions));
    const range = rangeOf(options);
    const turn = moveTurn(start, angleOf(knob, event), range);
    const flags = { held: false, moved: false, opened: false, fromRing: isOnDialHit(event.target) };
    const { pointerId } = event;
    return { pointerId, knob, range, turn, reported: current, start: pointOf(event), ...flags };
};

/** 呢個手勢未開就開（字母盤閂埋先開） */
const openOnce = (drag: Drag, latest: Latest) => {
    if (drag.opened || latest.current.open) return;
    drag.opened = true;
    latest.current.onStart();
};

/** 郁過門檻未（未郁過先要量） */
const beyondThreshold = (drag: Drag, event: PointerEvent, options: KnobTurnOptions) =>
    drag.moved || movedBeyond(drag.start, pointOf(event), options.layout.knob.turnThresholdPx);

/** 擰：指針跟手指；最近嗰隻碟變咗先報。回傳指針角度；唔係擰緊 = null */
const turnBy = (drag: Drag, event: PointerEvent, latest: Latest): number | null => {
    if (!beyondThreshold(drag, event, latest.current)) return null;
    drag.moved = true;
    openOnce(drag, latest);
    drag.turn = moveTurn(drag.turn, angleOf(drag.knob, event), drag.range);
    const position = nearestIndex(drag.turn.pointerDeg, drag.range, latest.current.positions);
    if (position !== drag.reported) {
        drag.reported = position;
        latest.current.onTurn(position);
    }
    return drag.turn.pointerDeg;
};

/** 㩒住夠 dialHoldMs 嘅計時；unmount 時取消 */
const useHoldTimer = () => {
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const cancel = () => clearTimeout(timer.current);
    const start = (onHeld: () => void) => {
        cancel();
        timer.current = setTimeout(onHeld, MOTION.input.dialHoldMs);
    };
    useEffect(() => () => clearTimeout(timer.current), []);
    return { start, cancel };
};

/** 輕㩒（冇擰、冇㩒住）：開／收 */
const toggle = ({ current: options }: Latest) =>
    options.open ? options.onEnd() : options.onStart();

/** 㩒住夠時間：記低，未開就開 */
const markHeld = (drag: Drag, latest: Latest) => {
    drag.held = true;
    openOnce(drag, latest);
};

/** 手勢完咗：碟疊吸附（冇小數位置）、唔再㩒住（W-079） */
const letGo = ({ current: options }: Latest) => {
    options.onLiveTurn?.(null);
    options.onGrab?.(false);
};

/** 呢個 pointer 係㩒落旋鈕嗰個：回傳佢嘅手勢；唔係 = null */
const ownedBy = (dragRef: DragRef, event: PointerEvent) =>
    dragRef.current?.pointerId === event.pointerId ? dragRef.current : null;

/**
 * 手勢狀態：而家擰緊嗰個（dragRef）、指針角度、計時器。`begin` = 㩒落旋鈕；
 * `end` = 完咗（`tapped` = 正常鬆手，輕㩒先開收）
 */
const useDragState = (latest: Latest, hitRef: RefObject<SVGCircleElement | null>) => {
    const dragRef: DragRef = useRef<Drag | null>(null);
    const [liveDeg, setLiveDeg] = useState<number | null>(null);
    const hold = useHoldTimer();
    const begin = (event: PointerEvent<SVGGElement>) => {
        if (dragRef.current) return;
        dragRef.current = grab(event, hitRef.current, latest.current);
        const drag = dragRef.current;
        if (drag) latest.current.onGrab?.(true);
        if (drag && !drag.fromRing) hold.start(() => markHeld(drag, latest));
    };
    const end = (tapped: boolean) => {
        const done = dragRef.current;
        hold.cancel();
        dragRef.current = null;
        setLiveDeg(null);
        if (done) letGo(latest);
        if (tapped && done && !done.moved && !done.held && !done.fromRing) toggle(latest);
    };
    /** 擰：只跟㩒落嗰個 pointer */
    const move = (event: PointerEvent) => {
        const drag = ownedBy(dragRef, event);
        const deg = drag ? turnBy(drag, event, latest) : null;
        if (deg === null) return;
        hold.cancel();
        setLiveDeg(deg);
        latest.current.onLiveTurn?.(deg);
    };
    return { dragRef, liveDeg, begin, move, end };
};

/**
 * 旋鈕嘅 pointer 手勢：`liveDeg` = 擰緊時指針嘅角度（null = 跟 current）；`turning` = 㩒住緊旋鈕；
 * `drop` = 放棄手勢（Esc）；`dropUnmoved` = 未擰過先放棄（蓋住嗰刻，S-945：鬆手、㩒住到期都唔開字母盤）
 */
export const useKnobGesture = (latest: Latest) => {
    const hitRef = useRef<SVGCircleElement>(null);
    const { dragRef, liveDeg, begin, move, end } = useDragState(latest, hitRef);
    const onPointerUp = (event: PointerEvent) => {
        if (ownedBy(dragRef, event)) end(true);
    };
    const cancel = (event: PointerEvent) => {
        if (ownedBy(dragRef, event)) end(false);
    };
    // 有 capture 時離開只會喺放手之後先嚟；冇 capture 而又未擰未㩒住：當放棄
    const onPointerLeave = (event: PointerEvent) => {
        const drag = ownedBy(dragRef, event);
        if (drag && !drag.moved && !drag.held) end(false);
    };
    const pointer = { onPointerDown: begin, onPointerMove: move, onPointerUp };
    const handlers = { ...pointer, onPointerLeave, onPointerCancel: cancel };
    const turning = () => dragRef.current !== null;
    const drop = () => end(false);
    const dropUnmoved = () => {
        if (dragRef.current && !dragRef.current.moved) end(false);
    };
    return {
        hitRef,
        liveDeg,
        turning,
        drop,
        dropUnmoved,
        handlers: { ...handlers, onLostPointerCapture: cancel },
    };
};
