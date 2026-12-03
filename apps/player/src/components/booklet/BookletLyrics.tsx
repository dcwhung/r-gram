import type { BookletView } from '../../app/bookletView';
import { t } from '../../i18n/t';
import { hasWords } from '../../lyrics/lyricsJson';
import { type LyricsState, useLyrics } from '../../lyrics/useLyrics';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import type { TextMeasure } from '../../utils/textMeasure';
import { px } from '../svgNumber';
import { prefersReducedMotion } from '../../utils/motion';
import { PlainLyrics } from './PlainLyrics';
import { RollingLyrics } from './RollingLyrics';
import { LyricsNotice } from './LyricsNotice';

/** 有字嘅歌詞；冇（攞緊、冇歌詞檔、攞唔到、全部空白）= null */
const wordsOf = (state: LyricsState) =>
    state.status === 'ready' && hasWords(state.lyrics) ? state.lyrics : null;

/** 中心位（以前框嘅位置）嘅提示：冇歌詞（冇檔或者全部空白）、攞唔到；攞緊、有歌詞 = 冇提示 */
const noticeOf = (state: LyricsState): string | null => {
    if (state.status === 'failed') return t('booklet.lyricsFailed');
    if (state.status === 'none') return t('booklet.noLyrics');
    return state.status === 'ready' && !hasWords(state.lyrics) ? t('booklet.noLyrics') : null;
};

interface BookletLyricsProps {
    layout: StageLayout;
    booklet: BookletView;
    measure: TextMeasure;
    playing: boolean;
    /** 全長（秒）；未知 = null（T-135：連續捲動嘅尾段） */
    durationSec?: number | null;
    /** 已播（秒；store 嘅，一秒一格）：暫停時變咗歌詞先行一格（W-086） */
    positionSec?: number;
}

/**
 * 歌書嘅歌詞（T-082；Functional Spec D22、D32、D38，Technical Spec「歌書歌詞版面」）：揀邊個版面跟歌詞檔嘅 `synced`：
 * 有時間標記 = 連續捲動（T-135、T-138，CR-016、CR-017；RollingLyrics：弧線；減少動態效果 = 每個有時間嘅行即時跳）；
 * 冇 = 直身一欄（PlainLyrics）。攞緊：乜都唔畫（未知有冇時間標記）；冇歌詞、攞唔到：中心位一行提示
 *（設計稿冇畫，同冇歌嘅歌單一樣做法，D39）。設計稿第 23 版補四：任何情況都冇 highlight 框。換歌 = 由頭排（以歌做 key）
 */
export const BookletLyrics = (props: BookletLyricsProps) => {
    const { layout, booklet, measure, playing } = props;
    const state = useLyrics(booklet.lyricsUrl);
    const { extraUnits } = useStageFitContext();
    const lyrics = wordsOf(state);
    if (lyrics && !lyrics.synced) {
        return (
            <PlainLyrics
                key={booklet.trackId}
                layout={layout}
                lines={lyrics.lines}
                measure={measure}
            />
        );
    }
    const notice = noticeOf(state);
    return (
        <g transform={`translate(0 ${px(extraUnits)})`}>
            {lyrics?.synced ? (
                <RollingLyrics
                    key={booklet.trackId}
                    layout={layout}
                    lines={lyrics.lines}
                    measure={measure}
                    playing={playing}
                    durationSec={props.durationSec ?? null}
                    positionSec={props.positionSec ?? 0}
                    reduced={prefersReducedMotion()}
                />
            ) : null}
            {notice ? <LyricsNotice layout={layout} text={notice} /> : null}
        </g>
    );
};
