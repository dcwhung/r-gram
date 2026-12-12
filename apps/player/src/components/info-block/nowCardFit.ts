/*
 * Duo 打開・直機蓋歌資訊卡嘅排位（純函數；T-167c；Duo 設計稿 nowCard()，數字喺 DUO_OPEN_PORTRAIT.nowCard）：
 * 左邊正方專輯圖；右邊音量條 + 歌名 + 心形、狀態行、進度線。量度由外面注入（字體載入完會換）
 */
import type { InfoLayout, NowCardLayout } from '../../stage/layouts';
import { breakAt } from '../../utils/breakAt';
import { ELLIPSIS, shrunkSize } from '../../utils/fitText';
import type { TextMeasure } from '../../utils/textMeasure';
import type { SquareBox } from '../rotate-notice/BrandSquare';
import { SONG_WEIGHT } from './songFit';

export interface NowCardFit {
    cover: SquareBox;
    /** 右邊一欄：起點同闊度（狀態行、進度線用） */
    text: { x: number; width: number };
    /** 音量條（腳企喺歌名基線） */
    bars: InfoLayout['bars'];
    /** 歌名基線 */
    songY: number;
    title: { x: number; size: number; text: string };
    /** 心形中心 */
    heart: { x: number; y: number };
    /** 狀態行基線 */
    metaY: number;
    /** 進度線頂 */
    progressY: number;
}

const HALF = 2;

/** 專輯圖、右邊一欄、三條基線（設計稿：碟名・年份細字拎走咗，歌名嗰行對齊專輯圖中間偏上） */
const frame = (card: NowCardLayout) => {
    const textX = card.x + card.cover.size + card.gap;
    const songY = card.centreY - card.blockUp + card.songGap;
    const metaY = songY + card.meta.gap;
    return {
        cover: { x: card.x, y: card.centreY - card.cover.size / HALF, size: card.cover.size },
        text: { x: textX, width: card.right - textX },
        songY,
        metaY,
        progressY: metaY + card.progress.gap,
    };
};

/** 音量條：位置、大細跟卡；高度比例同跳動範圍跟左上（info.bars） */
const cardBars = (card: NowCardLayout, info: InfoLayout, x: number): InfoLayout['bars'] => {
    const { width, step, height, corner } = card.bars;
    return { ...info.bars, x, step, width, height, corner, lift: 0 };
};

/** 設計稿：66 每次縮 2 到 44；44 都放唔落 = breakAt(歌名, 可用闊度 − 44)[0] + 「…」（英文字唔喺中間斬） */
const fitTitle = (title: string, card: NowCardLayout, room: number, measure: TextMeasure) => {
    const { size, minSize, step } = card.song;
    const widthAt = (text: string, at: number) =>
        measure(text, { family: 'cjk', size: at, weight: SONG_WEIGHT, spacing: 0 });
    const fitted = shrunkSize(title, { size, minSize, step, maxWidth: room, measure: widthAt });
    if (fitted !== null) return { size: fitted, text: title, width: widthAt(title, fitted) };
    const [kept] = breakAt(title, room - minSize, (text) => widthAt(text, minSize));
    const text = kept + ELLIPSIS;
    return { size: minSize, text, width: widthAt(text, minSize) };
};

export const nowCardFit = (
    card: NowCardLayout,
    info: InfoLayout,
    title: string,
    measure: TextMeasure,
): NowCardFit => {
    const base = frame(card);
    const titleX = base.text.x + card.bars.step * info.bars.levels.length + card.bars.gap;
    const room = card.right - titleX - card.heart.room;
    const { width, ...shown } = fitTitle(title, card, room, measure);
    return {
        ...base,
        bars: cardBars(card, info, base.text.x),
        title: { x: titleX, ...shown },
        heart: {
            x: titleX + width + card.heart.gap,
            y: base.songY - shown.size * info.heart.rise,
        },
    };
};
