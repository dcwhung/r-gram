/*
 * Duo 打開・直唱盤嗰半嘅 MV 資訊（純函數；T-167f；Duo 設計稿 mvDeck()、openPortraitInner() 嘅 mv-deck-in／out）：
 * 歌資訊卡同機蓋一樣跟載入嘅歌，但狀態、時間、進度用 MV 嘅（`{ ...st, paused: mvPaused, elapsedText: MV.time,
 * progress: MV.progress }`）；唱片開 MV 時停咗，佢嘅時間唔出
 */
import type { RotateState, RotateView } from '../components/rotate-notice/rotateView';
import { elapsedText } from './homeView';
import type { TvView } from './tvView';

const STATUS_KEY = {
    playing: 'miniTurntable.playing',
    paused: 'miniTurntable.paused',
    failed: 'track.failed',
} as const satisfies Partial<Record<RotateState, RotateView['statusKey']>>;

type MvState = keyof typeof STATUS_KEY;

/** 載入失敗；暫停（❚❚ 著燈）；其餘（播緊、載入緊、熄機緊）當播緊 */
const mvState = ({ failed, active }: TvView): MvState => {
    if (failed) return 'failed';
    return active === 'pause' ? 'paused' : 'playing';
};

export const mvCardView = (song: RotateView, tv: TvView): RotateView => {
    const state = mvState(tv);
    return {
        ...song,
        state,
        statusKey: STATUS_KEY[state],
        elapsedText: state === 'failed' ? null : elapsedText(tv.positionSec, tv.durationSec),
        progress: tv.progress,
        spinning: state === 'playing',
    };
};

/** 開 MV 淡入上移；已經升起咗（轉機返嚟，S-866）唔再入場；熄機淡出落 */
export const mvDeckClass = (phase: TvView['phase'], risen: boolean): string => {
    if (phase === 'closing') return 'mv-deck mv-deck--out';
    return risen ? 'mv-deck' : 'mv-deck mv-deck--in';
};
