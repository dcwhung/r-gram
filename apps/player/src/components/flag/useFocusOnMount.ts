import { type RefObject, useEffect, useRef } from 'react';

/**
 * 出現嗰一刻攞焦點（`enabled` 只睇第一次 render：之後變咗都唔再搶焦點）。Preload 重試（B-075 ④）：
 * 重試掣㩒完就消失，焦點唔可以跌去 body，所以交畀接住佢位嘅元素
 */
export const useFocusOnMount = (ref: RefObject<SVGGElement | null>, enabled: boolean): void => {
    const atMount = useRef(enabled);
    useEffect(() => {
        if (atMount.current) ref.current?.focus();
    }, [ref]);
};
