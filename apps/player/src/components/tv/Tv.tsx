import { type KeyboardEvent, useEffect, useRef } from 'react';
import type { TvView } from '../../app/tvView';
import { t } from '../../i18n/t';
import { useDesk } from '../../stage/DeskContext';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import { estimateTextWidth, type TextMeasure } from '../../utils/textMeasure';
import type { TvHandlers } from './TvButtons';
import { TvClip, TvMotion } from './TvMotion';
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
    /** 背後模糊層（預設有）；Duo 打開・直機蓋電視冇（設計稿唱盤嗰半唔模糊，T-167f） */
    veil?: boolean;
    /**
     * 呢條線（舞台單位）以下唔畫電視：Duo 打開・直機蓋電視由摺位升起、收返落摺位下面（設計稿機蓋 `<svg>` 裁走）；
     * 冇 = 唔裁
     */
    clipBottom?: number;
}

/** HomeScene 畫電視嗰層要嘅 props（手機 Tv；Duo 打開・直機蓋電視 LidTv，T-167f） */
export type TvLayerProps = Required<
    Pick<TvProps, 'layout' | 'tv' | 'handlers' | 'measure' | 'risen'>
>;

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

/**
 * 背後模糊層。電腦（CR-033 D242）模糊層淨係蓋機身；機身外面（枱面）㩒落去照算「電視以外」= ■（D181、W-180），
 * 所以前面加一塊透明、蓋成個視窗嘅感應層（tv.css），疊喺模糊層下面。其他版面冇呢塊（模糊層本身已經蓋成個視窗）
 */
const TvVeil = () => (
    <>
        {useDesk() && <div className="tv-hit" data-part="tv-hit" aria-hidden="true" />}
        <div className="tv-veil" data-part="tv-veil" />
    </>
);

/**
 * MV 電視（設計稿「MV 電視」tvSet()；Functional Spec US-007、§CR-002「MV 電視」、FR-038 過場）：
 * 背後一層模糊 + 薄紗（唱片機）→ 機身（升起／收埋）→ 螢幕（HTML `<video>`，開機／熄機）→ 片上面嘅玻璃（另一個 SVG）。
 * 貼底組：高身手機跟畫面底（FR-039）。熄機期間鎖住電視掣（Technical Spec「MV 電視過場」）。
 * 㩒電視以外（薄紗）= ■（useVeilTap；掃一下嘅門檻同旋鈕拖動一樣）。
 * Duo 打開・直機蓋電視（LidTv，T-167f）：冇模糊層（`veil`）、機身喺摺位裁走（`clipBottom`）。
 */
export const Tv = ({
    layout,
    tv,
    handlers,
    measure = estimateTextWidth,
    veil = true,
    ...props
}: TvProps) => {
    const { extraUnits } = useStageFitContext();
    const locked = tv.phase === 'closing';
    const { root, onKeyDown } = useTvKeys(locked, handlers.onStop);
    const { rise, onAnimationEnd } = useTvRise(props.risen);
    const parts = { layout, view: tv, handlers, locked, measure };
    const veilTap = useVeilTap({
        locked,
        slopPx: layout.tv.knobs.dragThresholdPx,
        onStop: handlers.onStop,
    });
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
            style={cssVars({ '--tv-rise': layout.tv.rise })}
        >
            {veil && <TvVeil />}
            <TvClip bottom={props.clipBottom}>
                <TvMotion
                    set={TV_SETS[props.variant ?? 'phone']}
                    parts={parts}
                    place={tvTransform(tvPlacement(layout, extraUnits))}
                    onAnimationEnd={onAnimationEnd}
                />
            </TvClip>
            <p className="visually-hidden" aria-live="polite" data-part="tv-notice">
                {tv.failed ? t('mv.failedNotice', { title: tv.title }) : null}
            </p>
        </div>
    );
};
