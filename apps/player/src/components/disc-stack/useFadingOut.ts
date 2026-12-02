/*
 * 碟疊入面啱啱收埋嘅碟（W-078；設計稿第 22 版 discs() 嘅 absent）：一隻碟由「喺度」變「唔喺度」（冇收藏，♥ 碟收埋），
 * 佢喺碟疊留低淡出（chromeFadeMs，同其他碟淡入淡出一樣），淡出完先拎走。一開始就唔喺度嘅碟唔畫。
 * 減少動態效果時 CSS 冇過場（即時睇唔到），計時照拎走。
 */
import { useEffect, useState } from 'react';
import type { DialEntry } from '../../app/dialView';
import { MOTION } from '../../config/motion';

const NONE: ReadonlySet<string> = new Set();
const SEPARATOR = '\n';

const absentKey = (entries: readonly DialEntry[]) =>
    entries
        .filter((entry) => entry.absent)
        .map((entry) => entry.albumId)
        .join(SEPARATOR);

const idsOf = (key: string): string[] => (key ? key.split(SEPARATOR) : []);

/** 淡出緊嘅碟（專輯 id） */
export const useFadingOut = (entries: readonly DialEntry[]): ReadonlySet<string> => {
    const key = absentKey(entries);
    const [last, setLast] = useState(key);
    const [fading, setFading] = useState(NONE);
    // render 期間調整 state（唔使 effect）：啱啱收埋嗰次 render 已經畫佢淡出
    if (key !== last) {
        const before = new Set(idsOf(last));
        const now = idsOf(key);
        setLast(key);
        setFading(new Set(now.filter((id) => fading.has(id) || !before.has(id))));
    }
    useEffect(() => {
        if (fading.size === 0) return undefined;
        const timer = setTimeout(() => setFading(NONE), MOTION.scene.chromeFadeMs);
        return () => clearTimeout(timer);
    }, [fading]);
    return fading;
};
