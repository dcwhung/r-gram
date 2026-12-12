/*
 * 橫向提示頁要顯示咩（純函數；CR-025、D205）：跟載入嘅歌（唔跟畫面上嘅碟），冇歌 = null（顯示 app logo）。
 * 資料全部來自主畫面嘅 HomeView（細唱片機嗰份載入資料 + 進度 + 時間字），唔另外接播放狀態。
 */
import type { HomeView } from '../../app/homeView';
import { captionKeys } from '../mini-turntable/MiniCaption';
import { t } from '../../i18n/t';
import type { AlbumLook, MiniView } from '../../app/miniView';
import { padTrackNumber } from '../../utils/formatTime';
import type { ArmPose } from '../tonearm/armPose';

export type RotateState = 'playing' | 'paused' | 'ended' | 'failed';

export type RotateSource = Pick<HomeView, 'mini' | 'progress' | 'timeText'>;

export interface RotateView extends Pick<
    MiniView,
    'accent' | 'glow' | 'coverUrl' | 'thumbUrl' | 'discStyle' | 'identity' | 'face' | 'title'
> {
    /** 歌嘅 id：變咗 = 轉咗歌，行轉碟動畫 */
    key: string;
    state: RotateState;
    /** 狀態字（「播放中」等），同細唱片機一樣 */
    statusKey: ReturnType<typeof captionKeys>['label'];
    albumTitle: string;
    year: number | null;
    trackNo: number | null;
    /** 「已播 / 全長」；載入失敗 = null */
    elapsedText: string | null;
    progress: number;
    armPose: ArmPose;
    /** 碟轉緊：只有播緊 */
    spinning: boolean;
    /** 專輯圖：歌原本嗰隻碟（Favourites 碟嘅歌都係真專輯嘅封面；用戶 2026-12-09） */
    cover: AlbumLook;
}

const stateOf = ({ ended, failed, paused }: MiniView): RotateState => {
    if (failed) return 'failed';
    if (ended) return 'ended';
    return paused ? 'paused' : 'playing';
};

export const rotateView = (source: RotateSource | null): RotateView | null => {
    const mini = source?.mini;
    if (!source || !mini) return null;
    const state = stateOf(mini);
    return {
        key: mini.trackId,
        state,
        statusKey: captionKeys(mini).label,
        albumTitle: mini.albumTitle,
        year: mini.albumYear,
        title: mini.title,
        trackNo: mini.trackNo,
        elapsedText: state === 'failed' ? null : source.timeText,
        progress: source.progress,
        armPose: mini.armPose,
        spinning: state === 'playing',
        accent: mini.accent,
        glow: mini.glow,
        coverUrl: mini.coverUrl,
        thumbUrl: mini.thumbUrl,
        discStyle: mini.discStyle,
        identity: mini.identity,
        face: mini.face,
        cover: mini.origin,
    };
};

/** 「第 07 首 · 1:33 / 4:31」；冇歌號 = ''；冇時間就淨係「第 07 首」 */
export const trackLine = (no: number | null, time: string | null): string => {
    if (no === null) return '';
    const padded = padTrackNumber(no);
    return time ? t('track.position', { no: padded, time }) : t('track.number', { no: padded });
};

/** 「播放中：第 07 首 · 0:43 / 4:31」（橫向提示頁、Duo 打開・直機蓋歌資訊卡共用，T-167c）；冇歌號就淨係狀態 */
export const statusLine = (view: RotateView): string => {
    const status = t(view.statusKey);
    const track = trackLine(view.trackNo, view.elapsedText);
    return track ? t('rotate.statusLine', { status, track }) : status;
};
