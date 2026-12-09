/*
 * 「變咗之後一段時間係 true」（A-010）：刻度重新分佈（`useRespread`）、弧線歌單打開過場（`useListEntrance`）
 * 共用。trigger 一變（同上次 render 唔同），嗰次 render 已經係 true（「render 期間調整 state」，唔使等
 * effect 閃一格），ms 之後變返 false；期間再變就由頭計。第一次 render 唔算。
 * `startsOn` 決定今次變化開唔開（例如收埋唔播、減少動態效果唔播）；冇畀 = 一變就開。
 */
import { useEffect, useState } from 'react';

const ALWAYS = (): boolean => true;

export const usePulse = <T>(
    trigger: T,
    ms: number,
    startsOn: (value: T) => boolean = ALWAYS,
): boolean => {
    const [last, setLast] = useState(trigger);
    const [pulsing, setPulsing] = useState(false);
    if (!Object.is(trigger, last)) {
        setLast(trigger);
        setPulsing(startsOn(trigger));
    }
    useEffect(() => {
        if (!pulsing) return undefined;
        const timer = setTimeout(() => setPulsing(false), ms);
        return () => clearTimeout(timer);
    }, [pulsing, last, ms]);
    return pulsing;
};
