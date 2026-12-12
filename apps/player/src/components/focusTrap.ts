/*
 * 舞台入面嘅 focus（WCAG 2.1 AA；review S-074；A-009 共用）：
 * - `trapTab`／`useModalKeys`：弧線歌單（T-037）同歌書（T-072）開住時 Esc = 收、Tab 兜圈。下面俾暗層蓋住嘅掣
 *   已經 `tabindex="-1"`（SVG 冇 `inert`），所以只係喺仲 Tab 得到嘅嘢之間轉
 * - `useFocusReturn`：overlay（電視、歌書）收埋之後 focus 交返打開佢嗰粒細掣
 * - `isButtonNow`：讀屏睇唔到（淡出、`inert`）嘅掣唔好 focus 落去
 */
import { type RefObject, useEffect, useRef } from 'react';

const TAB_STOPS = '[tabindex="0"]';

/** 讀屏睇得到（唔喺 aria-hidden / inert 入面）：淡出咗嘅掣（例如細唱片機）唔好 focus 落去 */
export const isButtonNow = (element: Element): boolean =>
    element.closest('[aria-hidden="true"], [inert]') === null;

/**
 * 舞台嘅最外層 <svg>：Duo 打開・橫每屏係舞台入面一個巢狀 <svg>（PaneFrame，CR-030），Tab 要喺成個舞台兜圈
 *（例如左屏歌書 → 右屏唱片夾）；手機冇巢狀，即係 ownerSVGElement
 */
const stageOf = (root: SVGGElement | null): SVGSVGElement | null => {
    let stage = root?.ownerSVGElement ?? null;
    while (stage?.ownerSVGElement) stage = stage.ownerSVGElement;
    return stage;
};

/** Tab 喺舞台入面兜圈：最後一個之後返第一個，反之亦然 */
export const trapTab = (root: SVGGElement | null, event: KeyboardEvent): void => {
    const stage = stageOf(root);
    if (!stage) return;
    const stops = [...stage.querySelectorAll<SVGElement>(TAB_STOPS)].filter(isButtonNow);
    if (stops.length === 0) return;
    const at = stops.findIndex((stop) => stop === document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    const from = at === -1 && event.shiftKey ? 0 : at;
    const next = stops[(from + step + stops.length) % stops.length];
    event.preventDefault();
    next?.focus();
};

/** 開住時（mount 期間）：Esc = 收返（同㩒暗位一樣，D25），Tab／Shift+Tab 喺舞台入面兜圈 */
export const useModalKeys = (root: RefObject<SVGGElement | null>, onClose: () => void) => {
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            } else if (event.key === 'Tab') {
                trapTab(root.current, event);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [root, onClose]);
};

/**
 * overlay 由開變收嗰下，focus 交返層入面 selector 嗰粒掣（唔捲）；`skip` = 今次唔郁（例如開 MV 取代歌書，
 * focus 喺電視）；掣讀屏睇唔到（淡出、inert）亦唔郁。回傳嗰層嘅 ref（喺佢入面搵掣）
 */
export const useFocusReturn = <T extends Element>(
    open: boolean,
    selector: string,
    skip = false,
) => {
    const layer = useRef<T>(null);
    const wasOpen = useRef(open);
    useEffect(() => {
        const closed = wasOpen.current && !open;
        wasOpen.current = open;
        if (!closed || skip) return;
        const button = layer.current?.querySelector<SVGElement>(selector);
        if (button && isButtonNow(button)) button.focus({ preventScroll: true });
    }, [open, selector, skip]);
    return layer;
};
