import { useLayoutEffect, useRef, useState } from 'react';
import type { Box } from './rotateFit';

export interface RotateBox {
    /** 成個畫面（SVG 用：碟要伸出設計畫面，貼住畫面邊） */
    screen: { width: number; height: number };
    /** 避開安全區之後嘅範圍（資訊欄用） */
    safe: Box;
}

const RESIZE_EVENTS = ['resize', 'orientationchange'] as const;

const windowSize = () => ({ width: window.innerWidth, height: window.innerHeight });

const measure = (outer: HTMLElement | null, inner: HTMLElement | null): RotateBox => {
    const screen = windowSize();
    if (!outer || !inner) return { screen, safe: { x: 0, y: 0, ...screen } };
    const o = outer.getBoundingClientRect();
    const i = inner.getBoundingClientRect();
    if (o.width <= 0 || o.height <= 0) return { screen, safe: { x: 0, y: 0, ...screen } };
    return {
        screen: { width: o.width, height: o.height },
        safe: { x: i.left - o.left, y: i.top - o.top, width: i.width, height: i.height },
    };
};

/** 量畫面同安全區（ResizeObserver）；量唔到（冇 ResizeObserver／冇尺寸）就用視窗尺寸 */
export const useRotateBox = () => {
    const outer = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [box, setBox] = useState<RotateBox>(() => measure(null, null));
    useLayoutEffect(() => {
        const update = () => setBox(measure(outer.current, inner.current));
        update();
        // 打橫左右對調（安全區換邊）尺寸唔變，ResizeObserver 唔會觸發：另外聽 resize／orientationchange（W-098）
        RESIZE_EVENTS.forEach((type) => window.addEventListener(type, update));
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
        if (outer.current) observer?.observe(outer.current);
        return () => {
            RESIZE_EVENTS.forEach((type) => window.removeEventListener(type, update));
            observer?.disconnect();
        };
    }, []);
    return { outer, inner, box };
};
