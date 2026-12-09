import { useLayoutEffect, useRef, useState } from 'react';
import { cssVars } from '../../utils/cssVars';
import { marqueeTiming } from './rotateMarquee';

/** 歌名字闊（放得落 = null） */
const useOverflowWidth = (title: string) => {
    const box = useRef<HTMLSpanElement>(null);
    const text = useRef<HTMLSpanElement>(null);
    const [width, setWidth] = useState<number | null>(null);
    useLayoutEffect(() => {
        const measure = () => {
            const full = text.current?.scrollWidth ?? 0;
            const room = box.current?.clientWidth ?? 0;
            setWidth(full > room ? full : null);
        };
        measure();
        void document.fonts?.ready.then(measure);
        if (typeof ResizeObserver === 'undefined' || !box.current) return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(box.current);
        return () => observer.disconnect();
    }, [title]);
    return { box, text, width };
};

const marqueeStyle = (width: number) => {
    const { shift, ms } = marqueeTiming(width);
    return cssVars({ '--marquee-shift': `${shift}px`, '--marquee-ms': `${ms}ms` });
};

/**
 * 歌名（用戶 2026-12-09）：放得落就靜止；放唔落就跑馬燈（兩份歌名首尾相接，第二份讀屏唔讀）。
 * 減少動態效果時唔郁，用「…」截短（rotateNotice.css）
 */
export const RotateTitle = ({ title }: { title: string }) => {
    const { box, text, width } = useOverflowWidth(title);
    const moving = width !== null;
    return (
        <span className="rotate-notice__title" ref={box}>
            <span
                className="rotate-notice__title-track"
                data-marquee={moving || undefined}
                style={moving ? marqueeStyle(width) : undefined}
            >
                <span className="rotate-notice__title-text" ref={text}>
                    {title}
                </span>
                {moving ? (
                    <span className="rotate-notice__title-text" aria-hidden="true">
                        {title}
                    </span>
                ) : null}
            </span>
        </span>
    );
};
