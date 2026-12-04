import type { LyricLine } from '@r-gram/catalog';
import { useMemo } from 'react';
import { usePlaybackClock } from '../../lyrics/PlaybackClock';
import { rollRows } from '../../lyrics/rollPosition';
import { useStageFitContext } from '../../stage/StageContext';
import { prefersReducedMotion } from '../../utils/motion';
import { px } from '../svgNumber';
import type { BookletLyricsProps } from './BookletLyrics';
import { LyricsNotice } from './LyricsNotice';
import { PausedColumn } from './PausedColumn';
import { RollingLyrics } from './RollingLyrics';
import { usePausedSwap } from './usePausedSwap';

interface TimedLyricsProps extends BookletLyricsProps {
    /** 有時間標記嘅歌詞；冇（攞緊、冇、攞唔到）= null */
    lines: readonly LyricLine[] | null;
    /** 冇歌詞、攞唔到嘅提示；冇 = null */
    notice: string | null;
}

/**
 * 有時間標記嘅歌詞（同佢嘅提示）：播緊 = 弧線連續捲動（RollingLyrics，T-135、T-138）；暫停緊 = 直排
 *（PausedColumn，T-141 D168），兩層交叉淡入淡出（usePausedSwap）。直排喺 DOM 先（讀屏先讀到佢嘅 aria-current）；
 * 以播放位置做 key：暫停時跳位 = 重新對正唱緊嗰句。弧線用碟嘅座標（貼底組），直排同冇時間標記一樣（plainColumn）
 */
export const TimedLyrics = (props: TimedLyricsProps) => {
    const { layout, measure, lines, notice } = props;
    const { extraUnits } = useStageFitContext();
    const clock = usePlaybackClock();
    // 跟暫停，唔跟歌詞到未：暫停緊打開歌書、歌詞遲啲先到 = 直接係直排（冇弧線可以交叉）
    const swap = usePausedSwap(Boolean(props.paused));
    const source = useMemo(() => rollRows(lines ?? []), [lines]);
    const positionSec = props.positionSec ?? 0;
    return (
        <>
            {lines && swap.column ? (
                <PausedColumn
                    key={positionSec}
                    {...{ layout, source, measure }}
                    t={clock()}
                    shown={swap.shown}
                />
            ) : null}
            <g transform={`translate(0 ${px(extraUnits)})`}>
                {lines ? (
                    <RollingLyrics
                        {...{ layout, lines, measure, positionSec }}
                        playing={props.playing}
                        durationSec={props.durationSec ?? null}
                        reduced={prefersReducedMotion()}
                        look={swap.roll}
                    />
                ) : null}
                {notice ? <LyricsNotice layout={layout} text={notice} /> : null}
            </g>
        </>
    );
};
