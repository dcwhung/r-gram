/*
 * Duo 打開・直機蓋歌資訊卡幾時出、做咩過場（純函數；T-167c；Duo 設計稿 infoParts()、openPortraitInner()、
 * setWheel()、閂歌書嘅 cardFresh）。播緊、暫停時機蓋用卡；揀碟、拎住另一隻碟、歌書、弧線歌單用返原本左上排法。
 */
import type { NowCardPhase } from '../components/info-block/NowCard';

/**
 * card = 出卡；dial = 字母盤開住（之前有卡就淡出落）；booklet = 歌書開住（閂返 = 卡入場）；
 * off = 冇歌載入、弧線歌單開住、拎住另一隻碟
 */
export type LidCardMode = 'card' | 'dial' | 'booklet' | 'off';

export interface LidCardSource {
    /** 有歌載入（播緊、暫停、播完嗰 3 秒、載入失敗） */
    loaded: boolean;
    holding: boolean;
    listOpen: boolean;
    booklet: boolean;
    dialOpen: boolean;
}

export const lidCardMode = (source: LidCardSource): LidCardMode => {
    if (!source.loaded || source.listOpen) return 'off';
    if (source.booklet) return 'booklet';
    if (source.dialOpen) return 'dial';
    return source.holding ? 'off' : 'card';
};

/** 上一次 render 嘅模式同卡嘅階段（冇卡 = null） */
export interface NowCardStep {
    mode: LidCardMode;
    phase: NowCardPhase | null;
}

/** 開 app 嗰下當之前冇卡：一出就係定咗嘅樣，冇入場 */
export const FIRST_CARD_STEP: NowCardStep = { mode: 'off', phase: null };

/** 有卡：收字母盤（之前淡出緊）、閂歌書 = 入場；留住 = 照舊；其他（返去大唱片機、收歌單）= 即出 */
const shownPhase = ({ mode, phase }: NowCardStep): NowCardPhase => {
    if (mode === 'booklet' || (mode === 'dial' && phase === 'out')) return 'in';
    return mode === 'card' && phase === 'in' ? 'in' : 'shown';
};

/**
 * 下一個階段：shown = 定咗；in = 卡入場（碟名一齊淡入）；out = 開字母盤之前有卡，舊卡淡出落（只係畫面）；
 * null = 唔畫卡（用原本左上排法）
 */
export const nextCardPhase = (previous: NowCardStep, mode: LidCardMode): NowCardPhase | null => {
    if (mode === 'card') return shownPhase(previous);
    if (mode !== 'dial') return null;
    const hadCard = previous.mode === 'card' || previous.phase === 'out';
    return hadCard && previous.phase !== null ? 'out' : null;
};
