/*
 * 細唱片機（純函數；Functional Spec FR-043、D58；Technical Spec「補充：第 18 版」）：拎住另一隻碟時喺右上角照播
 * 載入嘅碟。碟面、歌名、唱臂姿勢全部跟載入嘅碟（播放狀態），唔跟畫面上嘅碟。
 */
import type { CatalogDocument } from '@r-gram/catalog';
import { findTrack } from '../catalog/selectors';
import { discGlow } from '../favourites/favouritesAlbum';
import type { DiscIdentity } from '../components/disc/discFace';
import type { DiscStyle } from '../components/disc/discStyle';
import type { ArmPose } from '../components/tonearm/armPose';
import type { DialEntry, DiscFaceKind } from './dialView';
import type { PlaybackState } from '../playback/playbackState';

/** 細唱片機嘅字前面嘅 icon（T-124；設計稿第 22 版補一 miniStateIcon()）：▶ 播放中、❚❚ 已暫停、■ 已播完 */
export const MINI_ICON = {
    PLAYING: 'playing',
    PAUSED: 'paused',
    ENDED: 'ended',
} as const;

export type MiniIcon = (typeof MINI_ICON)[keyof typeof MINI_ICON];

/** 一隻碟嘅封面資料（封面、縮圖、專輯色、碟款、冇封面時嘅圓標） */
export type AlbumLook = Pick<
    DialEntry,
    'accent' | 'coverUrl' | 'thumbUrl' | 'discStyle' | 'identity'
>;

export interface MiniView {
    /** 拎住另一隻碟先顯示；唔顯示時照畫（淡出），但唔接受 pointer、唔入 Tab 次序 */
    shown: boolean;
    /** 載入嘅歌嘅 id（橫向提示頁用嚟分辨換咗歌，T-160）；冇歌 = '' */
    trackId: string;
    /** 載入嘅歌嘅歌名；catalog 搵唔到 = '' */
    title: string;
    /** 載入嘅歌喺碟入面嘅歌號、碟名同年份（橫向提示頁，CR-025；Favourites 碟嘅歌係原本嗰隻碟）；搵唔到 = null／'' */
    trackNo: number | null;
    albumTitle: string;
    albumYear: number | null;
    /** 唔係播緊（寫「已暫停」，D58 ①） */
    paused: boolean;
    /** 播完（寫「已播完」、唱針泊位，B-086 ⑥；觸發係 T-038） */
    ended: boolean;
    /** 載入失敗（寫「未能播放」、唱針泊位；US-004、D58 ①、S-242） */
    failed: boolean;
    armPose: ArmPose;
    /** 碟轉緊：播緊，而且細唱片機睇得到 */
    spinning: boolean;
    accent: string;
    glow: string;
    coverUrl: string | null;
    thumbUrl: string | null;
    /** Favourites 碟用自己嘅碟面（T-070） */
    face: DiscFaceKind;
    /** 碟款，同轉盤嗰格一樣（D123） */
    discStyle: DiscStyle;
    /** 冇封面／失敗碟面（T-158），同轉盤嗰格一樣 */
    identity: DiscIdentity | null;
    /**
     * 載入嘅歌原本嗰隻碟嘅封面資料（橫向提示頁嘅專輯圖，用戶 2026-12-09）：Favourites 碟嘅歌 = 真專輯；
     * catalog 搵唔到 = 載入嘅碟
     */
    origin: AlbumLook;
    /** 字前面嘅 icon；「未能播放」冇（U-28 🅰️：設計稿只畫三種） */
    icon: MiniIcon | null;
    /** icon 嘅顏色：同左上音量條（D139；W-080）：碟嘅專輯色，Favourites 碟 = FAVOURITES_ACCENT */
    iconColour: string;
}

/**
 * 載入嘅碟嘅唱臂姿勢（FR-040、D36、D58 ①）：播緊落針；用戶暫停升針；
 * 其他停低嘅原因（熄咗 MV、重開 app 回復）泊位。大唱片機喺畫面係載入嘅碟時都係用呢套
 */
export const loadedArmPose = (playback: PlaybackState): ArmPose => {
    if (playback.status === 'playing') return 'playing';
    return playback.status === 'paused' && playback.pauseReason === 'user' ? 'lifted' : 'parked';
};

/** 狀態 icon 跟字（D139、D58 ①）：播完 ■、播緊 ▶、其他停低 ❚❚；載入失敗冇 */
const iconOf = ({ status }: PlaybackState): MiniIcon | null => {
    if (status === 'error') return null;
    if (status === 'ended') return MINI_ICON.ENDED;
    return status === 'playing' ? MINI_ICON.PLAYING : MINI_ICON.PAUSED;
};

/** 載入嘅歌嘅資料（歌名、歌號，同佢原本嗰隻碟嘅碟名、年份）；catalog 搵唔到 = 空 */
const loadedSong = (document: CatalogDocument, { trackId }: PlaybackState) => {
    const found = trackId ? findTrack(document, trackId) : null;
    return {
        trackId: trackId ?? '',
        title: found?.track.title ?? '',
        trackNo: found?.track.no ?? null,
        albumTitle: found?.album.title ?? '',
        albumYear: found?.album.year ?? null,
    };
};

const lookOf = ({ accent, coverUrl, thumbUrl, discStyle, identity }: DialEntry): AlbumLook => ({
    accent,
    coverUrl,
    thumbUrl,
    discStyle,
    identity,
});

/** 歌原本嗰隻碟（Favourites 碟嘅歌搵返真專輯）；搵唔到 = 載入嘅碟 */
const originLook = (
    document: CatalogDocument,
    { trackId }: PlaybackState,
    entries: readonly DialEntry[],
    disc: DialEntry,
): AlbumLook => {
    const albumId = trackId ? findTrack(document, trackId)?.album.id : undefined;
    return lookOf(entries.find((entry) => entry.albumId === albumId) ?? disc);
};

/** 冇歌載入 = null；碟面用轉盤嗰格（Favourites 碟係 ♥ 格），所以封面同開 app 揀中嗰張一致 */
export const miniView = (
    document: CatalogDocument,
    playback: PlaybackState,
    entries: readonly DialEntry[],
    holding: boolean,
): MiniView | null => {
    const disc = entries.find((entry) => entry.albumId === playback.albumId);
    if (playback.status === 'idle' || !disc) return null;
    const playing = playback.status === 'playing';
    return {
        shown: holding,
        ...loadedSong(document, playback),
        paused: !playing,
        ended: playback.status === 'ended',
        failed: playback.status === 'error',
        armPose: loadedArmPose(playback),
        spinning: playing && holding,
        accent: disc.accent,
        glow: discGlow(disc.albumId, disc.accent),
        coverUrl: disc.coverUrl,
        thumbUrl: disc.thumbUrl,
        face: disc.face,
        discStyle: disc.discStyle,
        identity: disc.identity,
        origin: originLook(document, playback, entries, disc),
        icon: iconOf(playback),
        iconColour: disc.accent,
    };
};
