import { useRef } from 'react';
import { APP_VERSION } from '../../config/appVersion';
import { t } from '../../i18n/t';
import type { PreloadLayout } from '../../stage/layouts';
import { useBarMotion } from './useBarMotion';
import { useFocusOnMount } from './useFocusOnMount';

const PERCENT = 100;

interface ProgressLineProps {
    layout: PreloadLayout;
    progress: number;
    /** 填色嘅過場仲行緊未（T-137：Preload 等進度線行到盡頭先淡出） */
    onMoving: (moving: boolean) => void;
    /** 㩒重試之後出現：接住重試掣嘅焦點（B-075 ④；唔喺 Tab 次序） */
    focusOnMount?: boolean;
}

/**
 * 進度線（設計稿第 18 版 preloadCard()；US-001）。T-137（用戶 2026-12-03）：唔顯示百分比數字
 *（數字即時跳、進度線慢慢行，會見到「100」而條線未滿）；讀屏照讀 progressbar 嘅數值
 */
export const ProgressLine = (props: ProgressLineProps) => {
    const { layout, progress, onMoving, focusOnMount = false } = props;
    const { bar } = layout;
    const fill = useRef<SVGPathElement>(null);
    const group = useRef<SVGGElement>(null);
    useBarMotion(fill, progress, onMoving);
    useFocusOnMount(group, focusOnMount);
    const line = `M${bar.x} ${bar.y}h${bar.width}`;
    return (
        <g
            ref={group}
            tabIndex={focusOnMount ? -1 : undefined}
            className="preload-progress"
            role="progressbar"
            aria-label={t('preload.loading')}
            aria-valuemin={0}
            aria-valuemax={PERCENT}
            aria-valuenow={Math.round(progress * PERCENT)}
        >
            <path
                d={line}
                className="preload-bar"
                strokeWidth={bar.stroke}
                opacity={bar.trackOpacity}
            />
            <path
                ref={fill}
                data-part="bar-fill"
                d={line}
                className="preload-bar preload-bar-fill"
                strokeWidth={bar.stroke}
                // 用 dash 畫完成咗嘅一段：CSS 過場郁 offset（減少動態效果冇過場）
                pathLength={1}
                strokeDasharray="1 1"
                style={{ strokeDashoffset: 1 - progress }}
            />
        </g>
    );
};

/** 「R Gram」、「歌迷自製 非官方 · v版本」（FR-034；版本號由 build 注入） */
export const AppIdentity = ({ layout }: { layout: PreloadLayout }) => {
    const { name, notice } = layout;
    const footer = t('preload.footer', {
        notice: t('app.unofficial'),
        version: t('app.version', { version: APP_VERSION }),
    });
    return (
        <>
            <text
                className="preload-name"
                x={name.x}
                y={name.y}
                fontSize={name.size}
                letterSpacing={name.spacing}
            >
                {t('app.name')}
            </text>
            <text
                className="preload-notice"
                x={notice.x}
                y={notice.y}
                fontSize={notice.size}
                letterSpacing={notice.spacing}
            >
                {footer}
            </text>
        </>
    );
};
