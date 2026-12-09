/*
 * 「先行過場，完咗先做」（A-010）：收返歌書（`useBookletClosing`）、㩒碟面先收歌單欄（`useListOpener`）共用。
 * 一次只得一個計時：等緊期間再 `run` 唔理。減少動態效果（`durationFor` = 0）或者 `wait` = false：即刻做。
 * `cancel` = 唔再等（唔做）；unmount 時取消。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { durationFor } from '../utils/motion';

type Timer = ReturnType<typeof setTimeout>;

export interface DelayedAction {
    /** 等緊（過場期間） */
    pending: boolean;
    /** 過場完先做 action；`wait` = false 即刻做。等緊期間唔理 */
    run: (action: () => void, wait?: boolean) => void;
    /** 唔再等：action 唔做 */
    cancel: () => void;
}

export const useDelayedAction = (ms: number): DelayedAction => {
    const timer = useRef<Timer | null>(null);
    const [pending, setPending] = useState(false);
    useEffect(() => () => clearTimeout(timer.current ?? undefined), []);
    const run = useCallback(
        (action: () => void, wait = true) => {
            if (timer.current !== null) return;
            const delay = wait ? durationFor(ms) : 0;
            if (delay === 0) return action();
            setPending(true);
            timer.current = setTimeout(() => {
                timer.current = null;
                setPending(false);
                action();
            }, delay);
        },
        [ms],
    );
    const cancel = useCallback(() => {
        if (timer.current === null) return;
        clearTimeout(timer.current);
        timer.current = null;
        setPending(false);
    }, []);
    return { pending, run, cancel };
};
