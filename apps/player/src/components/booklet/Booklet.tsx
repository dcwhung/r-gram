import { useMemo, useRef } from 'react';
import type { BookletView } from '../../app/bookletView';
import { t } from '../../i18n/t';
import { useStable } from '../../hooks/useLatest';
import { plainForInfo } from '../../lyrics/plainColumn';
import { dropLyrics, rollLayoutFor } from '../../lyrics/rollPose';
import { bleedSpan } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import type { TextMeasure } from '../../utils/textMeasure';
import { px } from '../svgNumber';
import './booklet.css';
import { BookletCredits } from './BookletCredits';
import { BookletLyrics } from './BookletLyrics';
import { BookletVeil, type VeilShape } from './BookletParts';
import { useBookletFocus } from './useBookletFocus';

interface BookletProps {
    layout: StageLayout;
    booklet: BookletView;
    /** 專輯著燈色（曲詞編監嘅字） */
    glow: string;
    measure: TextMeasure;
    /** 收返緊（過場期間；完咗外面先轉場景狀態） */
    closing: boolean;
    /** 㩒暗位、Esc：收返 */
    onClose: () => void;
    /** 播緊：有時間標記嘅歌詞跟歌行；暫停 = 停喺而家嗰行 */
    playing: boolean;
    /** 全長（秒）；未知 = null：歌詞連續捲動最後一句幾時行走（T-135） */
    durationSec?: number | null;
    /** 已播（秒；store 嘅，一秒一格）：暫停時變咗歌詞先行一格（W-086） */
    positionSec?: number;
    /** 暫停緊：有時間標記嘅歌詞改做直排（T-141） */
    paused?: boolean;
    /** 曲詞編監向下移一行（D203；BookletLayer 由 creditsLowered() 計） */
    creditsLowered?: boolean;
    /** 左上有單曲簡介（D201；BookletLayer 由 hasIntroNote() 計）：HomeView 歌詞讓開移低咗嘅「第 nn 首」行 */
    introNote?: boolean;
    /**
     * 左上有原本嗰隻碟一行（BookletLayer 由 hasOriginLine() 計；CUI-0004）：HomeView 歌詞讓開佢（冇簡介都要）；
     * 冇 = 跟 creditsLowered
     */
    originLine?: boolean;
    /** 暗層嘅擺法（Duo 打開・橫左屏歌書：蓋成個舞台、個窿喺右屏唱片夾，S-892；冇 = 手機：成個舞台、留唱片夾個窿） */
    veil?: VeilShape;
    /** 歌詞成組向下移（D203，Duo 打開・直機蓋 lyricDrop，B-161 A）；冇 = 0 */
    lyricDrop?: number;
}

/**
 * 歌詞用嘅版面：曲詞編監落咗一行（D203）少見一格（W-130）；HomeView 有單曲簡介弧線上面淨見整數格、直身一欄跟左上資訊
 * 移低（W-176）；機蓋 D203 歌詞成組落 `drop`（B-161 A）
 */
const useLyricsLayout = (
    layout: StageLayout,
    info: { origin: boolean; note: boolean },
    drop: number,
) => {
    const { origin, note } = info;
    return useMemo(
        () => dropLyrics(plainForInfo(rollLayoutFor(layout, origin, note), note, origin), drop),
        [layout, origin, note, drop],
    );
};

/**
 * 歌書（設計稿第 18 版「歌書（㩒 i）」booklet()；Functional Spec CR-002「歌書」、決定 5、D111；T-072）：
 * 暗層（中間留唱片夾個窿，蓋埋安全區外嘅延伸）→ 曲詞編監（左上資訊下面一欄）→ 歌詞（T-082：弧線，
 * 或者直身一欄，BookletLyrics）。三粒細掣同左上白字喺佢上面（BookletLayer、TopGroup）。
 * 打開：暗層淡入、曲詞編監逐行滑入（第 23 版補四：冇框線）；收返倒轉（`closing`）。減少動態效果：冇動畫（booklet.css）。
 * 喺貼頂組：曲詞編監跟左上資訊（貼頂）；暗層同歌詞用碟嘅座標（貼底，加返多出嚟嘅高度；FR-039）。
 */
export const Booklet = (props: BookletProps) => {
    const { layout, booklet, glow, measure, closing, onClose } = props;
    const lowered = props.creditsLowered ?? false;
    // 曲詞編監落咗一行（D203）：Duo 打開・橫歌書框上面少見一格歌詞（W-130）；手機原本嗰個。
    // HomeView 歌詞跟「有冇原本嗰隻碟一行」讓位（CUI-0004：Favourites 單曲冇簡介都有呢行），曲詞編監照舊跟 lowered
    const info = { origin: props.originLine ?? lowered, note: props.introNote ?? false };
    const lyricsLayout = useLyricsLayout(layout, info, props.lyricDrop ?? 0);
    const fit = useStageFitContext();
    const veil = bleedSpan(fit, fit.extraUnits);
    const root = useRef<SVGGElement>(null);
    const close = useStable(onClose);
    useBookletFocus(root, close);
    return (
        <g
            ref={root}
            data-part="booklet"
            className={closing ? 'booklet booklet--out' : 'booklet booklet--in'}
            role="dialog"
            aria-label={t('booklet.label', { title: booklet.title })}
            tabIndex={-1}
        >
            <g transform={`translate(0 ${px(fit.extraUnits)})`}>
                <BookletVeil
                    layout={layout}
                    top={veil.y}
                    height={veil.height}
                    onClose={close}
                    shape={props.veil}
                />
            </g>
            <BookletCredits
                layout={layout}
                credits={booklet.credits}
                glow={glow}
                measure={measure}
                lowered={lowered}
            />
            <BookletLyrics
                layout={lyricsLayout}
                booklet={booklet}
                measure={measure}
                playing={props.playing}
                durationSec={props.durationSec ?? null}
                positionSec={props.positionSec ?? 0}
                paused={props.paused ?? false}
            />
        </g>
    );
};
