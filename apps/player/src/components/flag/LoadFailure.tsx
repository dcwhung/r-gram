import { useRef } from 'react';
import { t } from '../../i18n/t';
import type { PreloadLayout } from '../../stage/layouts';
import { pressable } from '../pressable';
import { useFocusOnMount } from './useFocusOnMount';

const HALF = 2;

interface RetryButtonProps {
    layout: PreloadLayout;
    onRetry: () => void;
    /** 重試完再失敗：一出現就攞返焦點（B-075 ④） */
    focusOnMount?: boolean;
}

/** 重試掣：圓角外框；感應範圍上下左右各加到 44pt（`hit`） */
const RetryButton = ({ layout, onRetry, focusOnMount = false }: RetryButtonProps) => {
    const { retry } = layout.failure;
    const hitWidth = retry.width + retry.hit - retry.height;
    const ref = useRef<SVGGElement>(null);
    useFocusOnMount(ref, focusOnMount);
    return (
        <g
            ref={ref}
            className="preload-retry"
            aria-label={t('preload.retry')}
            {...pressable(onRetry)}
        >
            <rect
                data-part="hit"
                className="preload-retry-hit"
                x={retry.x - hitWidth / HALF}
                y={retry.y - retry.hit / HALF}
                width={hitWidth}
                height={retry.hit}
                rx={retry.hit / HALF}
            />
            <rect
                className="preload-retry-frame"
                x={retry.x - retry.width / HALF}
                y={retry.y - retry.height / HALF}
                width={retry.width}
                height={retry.height}
                rx={retry.height / HALF}
                strokeWidth={retry.stroke}
            />
            <text
                aria-hidden="true"
                className="preload-retry-text"
                x={retry.x}
                y={retry.y}
                fontSize={retry.size}
                letterSpacing={retry.spacing}
            >
                {t('preload.retry')}
            </text>
        </g>
    );
};

/** 冇 catalog：錯誤訊息同重試掣（US-001；設計稿冇畫，放喺進度線嘅位） */
export const LoadFailure = ({ layout, onRetry, focusOnMount = false }: RetryButtonProps) => {
    const { message } = layout.failure;
    return (
        <g data-part="failure">
            <text
                role="alert"
                className="preload-message"
                x={message.x}
                y={message.y}
                fontSize={message.size}
                letterSpacing={message.spacing}
            >
                {t('preload.failed')}
            </text>
            <RetryButton layout={layout} onRetry={onRetry} focusOnMount={focusOnMount} />
        </g>
    );
};
