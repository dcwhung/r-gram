/*
 * 刻度重新分佈緊未（Functional Spec D141；設計稿第 22 版補一 scaleRespreadMs）：格數一變（收藏第一首、
 * 全部取消、轉走留住咗嘅 ♥ 碟），之後 scaleRespreadMs 內係 true：指針同字母用呢段時間轉去新角度。
 * 第一次 render 唔算；減少動態效果由 CSS 處理（冇過場）。
 */
import { useEffect, useState } from 'react';
import { MOTION } from '../../config/motion';

export const useRespread = (positions: number): boolean => {
    const [last, setLast] = useState(positions);
    const [respreading, setRespreading] = useState(false);
    // render 期間調整 state（唔使 effect）：格數變嗰次 render 已經用重新分佈嘅過場
    if (positions !== last) {
        setLast(positions);
        setRespreading(true);
    }
    useEffect(() => {
        if (!respreading) return undefined;
        const timer = setTimeout(() => setRespreading(false), MOTION.scene.scaleRespreadMs);
        return () => clearTimeout(timer);
    }, [respreading, last]);
    return respreading;
};
