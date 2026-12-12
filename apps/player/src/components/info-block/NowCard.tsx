import { useMemo } from 'react';
import type { NowCardLayout } from '../../stage/layouts';
import { clamp01 } from '../../utils/math';
import { type RotateView, statusLine } from '../rotate-notice/rotateView';
import { px } from '../svgNumber';
import { EqBars } from './EqBars';
import { FavouriteHeart } from './FavouriteHeart';
import { NowCardCover } from './NowCardCover';
import type { InfoBlockProps } from './InfoBlock';
import '../../styles/cardMotion.css';
import './nowCard.css';
import { type NowCardFit, nowCardFit } from './nowCardFit';

/** shown = 定咗；in = 入場（閂歌書、收字母盤）；out = 開字母盤，舊卡淡出落（只係畫面） */
export type NowCardPhase = 'shown' | 'in' | 'out';

/** 機蓋歌資訊卡要嘅嘢：版面、載入嘅歌（同橫向提示頁一樣，`rotateView`）、過場階段 */
export interface NowCardInfo {
    layout: NowCardLayout;
    view: RotateView;
    phase: NowCardPhase;
}

type SongProps = Pick<
    InfoBlockProps,
    | 'info'
    | 'measure'
    | 'hitSize'
    | 'accent'
    | 'glow'
    | 'barsMoving'
    | 'favourite'
    | 'onFavourite'
    | 'songHidden'
>;

interface NowCardProps extends SongProps {
    card: NowCardInfo;
}

const PHASE_CLASS: Record<NowCardPhase, string> = {
    shown: 'now-card',
    in: 'now-card now-card--in',
    out: 'now-card now-card--out',
};

const HALF = 2;

/** 進度線：淺底一條全闊，著燈色填已播嗰段（設計稿 nowCard()） */
const Progress = ({ fit, card, glow }: { fit: NowCardFit; card: NowCardInfo; glow: string }) => {
    const { height, trackOpacity } = card.layout.progress;
    const line = { x: fit.text.x, y: fit.progressY, height, rx: height / HALF };
    return (
        <g data-part="now-card-progress">
            <rect
                data-part="now-card-progress-track"
                {...line}
                width={px(fit.text.width)}
                fill="#000"
                opacity={trackOpacity}
            />
            <rect
                data-part="now-card-progress-fill"
                {...line}
                width={px(fit.text.width * clamp01(card.view.progress))}
                fill={glow}
            />
        </g>
    );
};

/** 右邊：音量條 + 歌名 + 心形、「播放中：第 07 首 · 0:41 / 4:31」 */
const SongBlock = ({ fit, card, ...song }: SongProps & { fit: NowCardFit; card: NowCardInfo }) => {
    const { meta } = card.layout;
    return (
        <>
            <EqBars
                bars={fit.bars}
                accent={song.accent}
                top={fit.songY}
                moving={song.barsMoving ?? false}
            />
            <text
                data-part="now-card-title"
                className="info-song"
                x={fit.title.x}
                y={fit.songY}
                fontSize={fit.title.size}
                // 「…」截走咗嘅字：讀屏讀成個歌名
                aria-label={card.view.title}
            >
                {fit.title.text}
            </text>
            <FavouriteHeart
                info={song.info}
                at={fit.heart}
                hitSize={song.hitSize}
                favourite={song.favourite ?? false}
                glow={song.glow}
                hidden={(song.songHidden ?? false) || card.phase === 'out'}
                onPress={song.onFavourite}
            />
            <text
                data-part="now-card-status"
                className="info-track"
                x={fit.text.x}
                y={fit.metaY}
                fontSize={meta.size}
                letterSpacing={meta.spacing}
            >
                {statusLine(card.view)}
            </text>
        </>
    );
};

/**
 * Duo 打開・直機蓋歌資訊卡（T-167c；Duo 設計稿 nowCard()，排法跟手機橫向提示頁 CR-025）：左邊正方專輯圖連落影；
 * 右邊音量條 + 歌名（66，縮到 44 再用「…」）+ 心形掣、狀態行、進度線。碟名同年份照用上面大字（InfoBlock）。
 * 唔係 live region（每秒更新唔好讀出）；淡出緊（開字母盤）唔接觸控、讀屏唔讀，心形離開 Tab 次序
 */
export const NowCard = ({ card, ...song }: NowCardProps) => {
    const { info, measure } = song;
    const fit = useMemo(
        () => nowCardFit(card.layout, info, card.view.title, measure),
        [card.layout, info, card.view.title, measure],
    );
    const out = card.phase === 'out';
    return (
        <g
            data-part="now-card"
            className={PHASE_CLASS[card.phase]}
            aria-hidden={out || undefined}
            pointerEvents={out ? 'none' : undefined}
        >
            <NowCardCover look={card.view.cover} cover={card.layout.cover} box={fit.cover} />
            <SongBlock fit={fit} card={card} {...song} />
            <Progress fit={fit} card={card} glow={song.glow} />
        </g>
    );
};
