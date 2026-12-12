import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react';
import type { TvView } from '../../app/tvView';
import { t } from '../../i18n/t';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import { estimateTextWidth, type TextMeasure } from '../../utils/textMeasure';
import type { TvHandlers } from './TvButtons';
import { TvScreen } from './TvScreen';
import { TV_SETS, type TvVariant } from './TvSets';
import { tvPlacement, tvTransform } from './tvPlacement';
import { tvClassName, useTvRise } from './useTvRise';
import { useVeilTap } from './useVeilTap';
import './tv.css';

export type { TvHandlers } from './TvButtons';

interface TvProps {
    layout: StageLayout;
    tv: TvView;
    handlers: TvHandlers;
    /** 量歌名闊度（機身下面嘅歌名截短用） */
    measure?: TextMeasure;
    /** 邊款電視（手機；Duo 打開・橫側板電視，T-091f） */
    variant?: TvVariant;
    /** 一出就係升完嘅樣（轉機時電視已經開住，S-866） */
    risen?: boolean;
}

/** 開咗電視：focus 入電視（背後嘅唱片機 inert；HomeScene）；Esc = ■（同歌單 Esc 收返一樣） */
const useTvKeys = (locked: boolean, onStop: () => void) => {
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => root.current?.focus({ preventScroll: true }), []);
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || locked) return;
        event.preventDefault();
        onStop();
    };
    return { root, onKeyDown };
};

/** 同舞台一樣嘅畫布（闊 1080、高跟手機）：機身一層、片上面嘅玻璃一層 */
const TvSvg = ({ className, children }: { className: string; children: ReactNode }) => {
    const { heightUnits } = useStageFitContext();
    return (
        <svg
            className={className}
            viewBox={`0 0 ${DESIGN_WIDTH} ${heightUnits}`}
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMin meet"
        >
            {children}
        </svg>
    );
};

/**
 * MV 電視（設計稿「MV 電視」tvSet()；Functional Spec US-007、§CR-002「MV 電視」、FR-038 過場）：
 * 背後一層模糊 + 薄紗（唱片機）→ 機身（升起／收埋）→ 螢幕（HTML `<video>`，開機／熄機）→ 片上面嘅玻璃（另一個 SVG）。
 * 貼底組：高身手機跟畫面底（FR-039）。熄機期間鎖住電視掣（Technical Spec「MV 電視過場」）。
 * 㩒電視以外（薄紗）= ■（useVeilTap；掃一下嘅門檻同旋鈕拖動一樣）。
 */
export const Tv = ({ layout, tv, handlers, measure = estimateTextWidth, ...props }: TvProps) => {
    const { extraUnits } = useStageFitContext();
    const locked = tv.phase === 'closing';
    const { root, onKeyDown } = useTvKeys(locked, handlers.onStop);
    const { rise, onAnimationEnd } = useTvRise(props.risen);
    const { Body, Over } = TV_SETS[props.variant ?? 'phone'];
    const parts = { layout, view: tv, handlers, locked, measure };
    const veilTap = useVeilTap({
        locked,
        slopPx: layout.tv.knobs.dragThresholdPx,
        onStop: handlers.onStop,
    });
    const set = layout.tv;
    const place = tvTransform(tvPlacement(layout, extraUnits));
    return (
        <div
            ref={root}
            className={tvClassName(tv.phase, rise)}
            data-part="tv"
            role="group"
            aria-label={t('mv.tv')}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            {...veilTap}
            style={cssVars({ '--tv-rise': set.rise })}
        >
            <div className="tv-veil" data-part="tv-veil" />
            <div className="tv-motion" onAnimationEnd={onAnimationEnd}>
                <TvSvg className="tv-svg">
                    <g data-part="tv-set" transform={place}>
                        <Body {...parts} />
                    </g>
                </TvSvg>
                <TvScreen layout={layout} video={tv.video} failed={tv.failed} />
                <TvSvg className="tv-svg tv-svg--over">
                    <g transform={place}>
                        <Over {...parts} />
                    </g>
                </TvSvg>
            </div>
            <p className="visually-hidden" aria-live="polite" data-part="tv-notice">
                {tv.failed ? t('mv.failedNotice', { title: tv.title }) : null}
            </p>
        </div>
    );
};
