import { type AnimationEvent, useEffect, useState } from 'react';
import type { TvView } from '../../app/tvView';

/** waiting：喺起點（第 0 格）等；rising：升緊；risen：升完（除合成層） */
export type TvRise = 'waiting' | 'rising' | 'risen';

/** 機身升起嘅 keyframes 名（tv.css `@keyframes tv-rise`） */
const RISE_ANIMATION = 'tv-rise';

/**
 * 電視 mount 時喺起點等兩格先開始升（U-34 S8、效能報告 T-150 §2.2）：
 * 第一格瀏覽器畫出（raster）起點嘅電視，第二格先開始升，否則頭幾格要即場 raster 嘅濾鏡會跌格，
 * 加埋回彈 easing 睇落似「彈出嚟」。升完（機身自己嘅 animationend）就除合成層
 */
export const useTvRise = () => {
    const [rise, setRise] = useState<TvRise>('waiting');
    useEffect(() => {
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => setRise('rising'));
        });
        return () => cancelAnimationFrame(frame);
    }, []);
    // animationend 會由天線、螢幕冒上嚟：只認機身自己嘅升起
    const onAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget || event.animationName !== RISE_ANIMATION) return;
        setRise('risen');
    };
    return { rise, onAnimationEnd };
};

/** 電視 root 嘅 class：熄機優先；開住就跟升起階段（tv.css 嘅 tv--waiting／tv--open／tv--risen） */
export const tvClassName = (phase: TvView['phase'], rise: TvRise): string => {
    if (phase === 'closing') return 'tv tv--closing';
    if (rise === 'waiting') return 'tv tv--waiting';
    return rise === 'risen' ? 'tv tv--open tv--risen' : 'tv tv--open';
};
