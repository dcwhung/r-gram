/*
 * 旋鈕測試共用嘅擺位同手勢（Knob.test、KnobRing.test）：感應圈喺螢幕上嘅位置、角度、輕㩒、㩒住。
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MOTION } from '../../../config/motion';
import { PHONE_LAYOUT as LAYOUT } from '../../../stage/layouts';
import { Knob } from '../Knob';

export const POSITIONS = 22;
export const FROM_DEG = 185;
export const TO_DEG = 376.25;
export const STEP_DEG = (TO_DEG - FROM_DEG) / (POSITIONS - 1);
/** 第 pos 格（可以有小數）嘅刻度角度 */
export const angleOf = (pos: number) => FROM_DEG + pos * STEP_DEG;
/** 旋鈕感應圈喺螢幕上嘅位置：圓心 (200, 600)、半徑 50 px */
export const CENTRE = { x: 200, y: 600 };
export const RADIUS_PX = 50;
/** 第二隻手指（另一個 pointerId） */
export const SECOND = 2;
/** 輕㩒：㩒落放手之間嘅時間（短過 dialHoldMs） */
export const TAP_MS = 80;
/** 指針角度比較：px() 留一位小數（四捨五入），比較到半度 */
export const DEG_DIGITS = 0;
export const { dialHoldMs } = MOTION.input;

export const handlers = () => ({
    onStart: vi.fn(),
    onTurn: vi.fn(),
    onEnd: vi.fn(),
    onCancel: vi.fn(),
    onGrab: vi.fn(),
    onLiveTurn: vi.fn(),
});

export interface KnobSetUp {
    current?: number;
    open?: boolean;
    covered?: boolean;
    positions?: number;
}

/** 旋鈕（連外面一個掣同一個屬於字母盤嘅掣，睇「㩒外面」） */
const knobTree = (props: KnobSetUp, spies: ReturnType<typeof handlers>, extra?: ReactNode) => (
    <svg>
        <Knob
            layout={LAYOUT}
            positions={props.positions ?? POSITIONS}
            current={props.current ?? 10}
            open={props.open ?? false}
            accent="#c8442b"
            glow="#ffd0c0"
            valueText="KOMOREBI"
            covered={props.covered}
            {...spies}
        />
        {extra}
    </svg>
);

const placeHit = (container: Element) => {
    const hit = container.querySelector('[data-part="knob-hit"]') as Element;
    hit.getBoundingClientRect = () =>
        ({
            left: CENTRE.x - RADIUS_PX,
            top: CENTRE.y - RADIUS_PX,
            width: RADIUS_PX * 2,
            height: RADIUS_PX * 2,
        }) as DOMRect;
};

export const renderKnob = (props: KnobSetUp = {}, extra?: ReactNode) => {
    const spies = handlers();
    const view = render(knobTree(props, spies, extra));
    placeHit(view.container);
    const rerender = (next: KnobSetUp) => {
        view.rerender(knobTree({ ...props, ...next }, spies, extra));
        placeHit(view.container);
    };
    const pointer = () => view.container.querySelector('[data-part="knob-pointer"]') as SVGElement;
    const ring = () => view.container.querySelector('[data-part="dial-hit"]');
    return {
        ...view,
        rerender,
        spies,
        pointer,
        ring,
        knob: screen.getByRole('slider', { hidden: true }),
    };
};

/** 指針嘅角度（inline transform 入面嘅 rotate） */
export const pointerDeg = (pointer: SVGElement) =>
    Number(/rotate\(([-\d.]+)deg\)/.exec(pointer.style.transform)?.[1]);

/** 螢幕上離旋鈕中心 distance px、角度 deg 嘅一點 */
export const at = (deg: number, distance = RADIUS_PX * 2, pointerId = 1) => ({
    clientX: CENTRE.x + distance * Math.cos((deg * Math.PI) / 180),
    clientY: CENTRE.y + distance * Math.sin((deg * Math.PI) / 180),
    pointerId,
});

/** 㩒住旋鈕夠時間 */
export const hold = (knob: Element, point = at(0)) => {
    fireEvent.pointerDown(knob, point);
    act(() => vi.advanceTimersByTime(dialHoldMs));
};

/** 輕㩒一下（旋鈕或者字母盤圈） */
export const tap = (target: Element, point = at(0)) => {
    fireEvent.pointerDown(target, point);
    act(() => vi.advanceTimersByTime(TAP_MS));
    fireEvent.pointerUp(target, point);
};
