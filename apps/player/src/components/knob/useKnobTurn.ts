/*
 * 擰旋鈕（Functional Spec D131、D132、D102；Technical Spec「CR-012 → 旋鈕」）：
 * pointer 手勢（useKnobGesture）、㩒外面只收（useOutsideTap）、鍵盤同 Esc。
 * 唔再頭尾相接：指針、方向鍵、碟疊到刻度頭尾（第一隻碟、♥ 或者冇收藏時最後一隻真碟）就停（T-110 嘅 useSeamJump 拎走）。
 */
import { type KeyboardEvent, type RefObject, useEffect } from 'react';
import { useLatest } from '../../hooks/useLatest';
import { keyTarget } from './knobTurn';
import type { KnobTurnOptions } from './knobTurnOptions';
import { useKnobGesture } from './useKnobGesture';
import { useOutsideTap } from './useOutsideTap';

export type { KnobTurnOptions } from './knobTurnOptions';

/** 開／收字母盤嘅鍵 */
const TOGGLE_KEYS: readonly string[] = ['Enter', ' '];
/** 取消揀碟（返去開始嗰隻碟）嘅鍵（D102） */
const CANCEL_KEY = 'Escape';

/** 鍵盤（US-012）：Enter／Space 開收；方向鍵 / Home / End 未開先開，再轉（到頭就停） */
const keyboardTurn = (options: KnobTurnOptions) => (event: KeyboardEvent) => {
    if (TOGGLE_KEYS.includes(event.key)) {
        event.preventDefault();
        // 㩒住唔放嘅重覆 keydown 只計第一下
        if (!event.repeat) (options.open ? options.onEnd : options.onStart)();
        return;
    }
    const target = keyTarget(event.key, options.current, options.positions);
    if (target === null) return;
    event.preventDefault();
    if (!options.open) options.onStart();
    if (target !== options.current) options.onTurn(target);
};

/**
 * Esc = 取消（D102，用戶 2026-12-02 保留）：收字母盤，返去開始嗰隻碟（指針滑返去）；擰緊都放棄埋個手勢。
 * 喺 document 聽：擰完 focus 未必喺旋鈕（例如㩒咗 ♥）
 */
const useEscapeCancel = (latest: RefObject<KnobTurnOptions>, drop: () => void) => {
    const dropLatest = useLatest(drop);
    useEffect(() => {
        const onKeyDown = (event: globalThis.KeyboardEvent) => {
            if (event.key !== CANCEL_KEY || !latest.current.open) return;
            event.preventDefault();
            dropLatest.current();
            latest.current.onCancel();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [latest, dropLatest]);
};

/** 蓋住嗰刻（covered 變 true）：㩒落咗未擰過嘅手勢放棄；擰緊嘅照做完（S-945） */
const useDropWhenCovered = (covered: boolean, dropUnmoved: () => void) => {
    const dropLatest = useLatest(dropUnmoved);
    useEffect(() => {
        if (covered) dropLatest.current();
    }, [covered, dropLatest]);
};

export const useKnobTurn = (options: KnobTurnOptions) => {
    const latest = useLatest(options);
    const { hitRef, liveDeg, turning, drop, dropUnmoved, handlers } = useKnobGesture(latest);
    useEscapeCancel(latest, drop);
    useDropWhenCovered(options.covered ?? false, dropUnmoved);
    useOutsideTap({
        isOpen: () => latest.current.open,
        isTurning: turning,
        onOutside: () => latest.current.onEnd(),
    });
    return { hitRef, liveDeg, handlers: { ...handlers, onKeyDown: keyboardTurn(options) } };
};
