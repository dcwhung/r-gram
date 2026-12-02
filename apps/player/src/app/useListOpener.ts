import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MOTION } from '../config/motion';
import { prefersReducedMotion } from '../utils/motion';
import { isButtonNow } from './useSpindleFocus';

interface ListOpening {
    /** 碟名下面有歌單欄（未揀歌、拎住另一隻碟；heldTracksView） */
    hasColumn: boolean;
    /** 真正打開弧線歌單（useHome；佢自己再睇開唔開得） */
    onOpenList: () => void;
}

/**
 * 㩒碟面（D127；設計稿第 21 版 openList()）：有歌單欄就先收起（`columnCollapseMs`），收埋先開弧線歌單；
 * 冇歌單欄（呢隻碟播緊）或者減少動態效果 = 即刻開。收起期間再㩒唔理。收埋嗰下用最新嘅 handler
 *（佢睇最新嘅狀態：例如期間開咗字母盤就唔開）；場景冇咗就唔開
 */
const useCollapseThenOpen = ({ hasColumn, onOpenList }: ListOpening) => {
    const latest = useRef(onOpenList);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [collapsing, setCollapsing] = useState(false);
    useEffect(() => {
        latest.current = onOpenList;
    }, [onOpenList]);
    useEffect(
        () => () => {
            if (timer.current !== null) clearTimeout(timer.current);
        },
        [],
    );
    const openList = useCallback(() => {
        if (timer.current !== null) return;
        if (!hasColumn || prefersReducedMotion()) {
            latest.current();
            return;
        }
        setCollapsing(true);
        timer.current = setTimeout(() => {
            timer.current = null;
            setCollapsing(false);
            latest.current();
        }, MOTION.scene.columnCollapseMs);
    }, [hasColumn]);
    return { openList, collapsing };
};

/**
 * 碟面開收弧線歌單：㩒碟面先收歌單欄再開（D127，`openList`、`collapsing`）；
 * 收返歌單（㩒暗位、Esc；S-074、T-037）之後，focus 交返打開歌單嘅碟面（唱片夾一定係 play，
 * 開歌單一律經碟面，B-086 ③）。碟面會重新 mount，所以先同步 render 完先 focus 新嗰個；
 * 碟面唔喺度（例如收返嗰下已經冇得開歌單）就交畀唱片夾
 */
export const useListOpener = (spindleRef: RefObject<SVGGElement | null>, opening: ListOpening) => {
    const faceRef = useRef<SVGPathElement>(null);
    const closeList = (action: () => void) => (): void => {
        flushSync(action);
        const face = faceRef.current;
        const target = face && isButtonNow(face) ? face : spindleRef.current;
        if (target && isButtonNow(target)) target.focus();
    };
    return { faceRef, closeList, ...useCollapseThenOpen(opening) };
};
