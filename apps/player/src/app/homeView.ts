/*
 * 主頁畫面要嘅衍生值（純函數）：由場景狀態、播放狀態同 catalog 計，唔另外存（Technical Spec「衍生狀態唔另外存」）。
 * 左上資訊、唱片夾同歌號跟播緊嘅歌（播放狀態），唔跟 `selectedTrackId`（backlog B-029、B-030）。
 */
import {
    type CatalogAlbum,
    type CatalogDocument,
    type CatalogTrack,
    mediaUrl,
    NEUTRAL_ACCENT,
} from '@r-gram/catalog';
import { coverVariantOf, type CoverVariants, NO_COVER_PICKS } from '../catalog/coverVariants';
import { albumArt, albumTracks, findAlbum, isPlayable } from '../catalog/selectors';
import type { ArmPose } from '../components/tonearm/armPose';
import type { SpindleMode, SpindleTarget } from '../components/spindle/Spindle';
import { t } from '../i18n/t';
import { DEFAULT_PLAY_MODE, type PlayMode } from '../playback/playModes';
import { formatTime } from '../utils/formatTime';
import { discGlow } from '../favourites/favouritesAlbum';
import { type BookletView, bookletView } from './bookletView';
import { dialView, type DialView } from './dialView';
import { type FavouriteParts, favouriteParts } from './favouritesView';
import { trackRow, type TrackColumnView, trackColumnView, type TrackRow } from './heldTracksView';
import { isHolding, isLoadedHere, loadedAlbumOf } from './holding';
import { type ArcListView, listView } from './listView';
import { loadedArmPose, type MiniView, miniView } from './miniView';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import type { PlaySequence } from '../playback/playbackController';
import type { StageState } from './stageReducer';

/**
 * 唱臂姿勢（FR-040、D36）：其餘情況（未揀歌、MV、熄 MV 之後、重開 app、拎住另一隻碟）一律泊位。
 * 拎住另一隻碟時大唱片機嘅唱臂淡出咗；載入嘅碟嘅唱臂喺細唱片機（miniView）
 */
export const armPose = (stage: StageState, playback: PlaybackState): ArmPose =>
    !isLoadedHere(stage, playback) || stage.overlay === 'mv' ? 'parked' : loadedArmPose(playback);

/** 唱片夾：歌單入面係 play；呢隻碟有歌就 pause / play；未揀歌 = play（播第一首，B-086 ③） */
export const spindleMode = (stage: StageState, playback: PlaybackState): SpindleMode => {
    if (stage.scene === 'list') return 'list';
    if (!isLoadedHere(stage, playback)) return 'idle';
    return playback.status === 'playing' && stage.overlay !== 'mv' ? 'playing' : 'paused';
};

/**
 * 打開歌單時框入面嘅歌（US-004）：載入嘅碟 = 播緊（暫停緊）嗰首（設計稿 SONG = 框入面嗰首，T-037）；
 * 未揀歌嘅碟 = 第一首播得嘅（設計稿第 21 版 openList()；B-086 ②）
 */
export const listFocusTrackId = (
    document: CatalogDocument,
    stage: StageState,
    playback: PlaybackState = IDLE_PLAYBACK,
): string | null => {
    if (isLoadedHere(stage, playback)) return playback.trackId;
    if (!stage.viewAlbumId) return null;
    return albumTracks(document, stage.viewAlbumId).find(isPlayable)?.id ?? null;
};

export interface HomeView extends FavouriteParts {
    album: CatalogAlbum | null;
    /** 左上顯示、唱片夾控制嘅歌：播放狀態入面嗰首（要係呢隻碟嘅） */
    track: CatalogTrack | null;
    accent: string;
    glow: string;
    /** 封面圖網址；冇封面 = null（碟面用專輯色） */
    coverUrl: string | null;
    spindle: SpindleMode;
    /** 㩒唱片夾會播邊首（讀屏名，B-088 ③）；播緊（㩒 = 暫停）或者冇歌播得 = null */
    spindleTarget: SpindleTarget | null;
    armPose: ArmPose;
    /** 播放進度 0–1 */
    progress: number;
    /** 全長（秒）；未知 = null（歌詞連續捲動嘅尾段用，T-135） */
    durationSec: number | null;
    /** 已播（秒；一秒一格、跳位即刻變）：歌書歌詞暫停時位置變咗先行一格（T-135 W-086） */
    positionSec: number;
    /**
     * 「第 nn 首 · 」後面：已播 / 全長 `m:ss / m:ss`（D130）；全長未知（metadata 未到）只出已播；
     * 載入失敗 = 一行錯誤提示（US-004）
     */
    timeText: string;
    /** 呢隻碟嘅歌載入失敗（唱臂泊位、唱片夾 play；再㩒 = 由泊位重新開始同一首） */
    failed: boolean;
    /** 而家嘅播放模式（模式掣嘅 icon 同名） */
    mode: PlayMode;
    hasSong: boolean;
    /** 左上嗰首有歌詞（catalog `track.lyrics`；D128：冇就 i 掣變灰） */
    hasLyrics: boolean;
    hasMv: boolean;
    playing: boolean;
    /** 暫停緊（用戶暫停、重開 app 泊位）：歌書有時間標記嘅歌詞改做直排（T-141，D168）；開場、播完嗰 3 秒唔係 */
    paused: boolean;
    /** 左上音量條跳動（D129）：播緊而且字母盤冇開；暫停、未揀歌、電視開住靜止（減少動態效果由 CSS 靜止） */
    barsMoving: boolean;
    listOpen: boolean;
    bookletOpen: boolean;
    mvOpen: boolean;
    /** 歌書（T-072）：開住而且有歌先有；冇 = null */
    booklet: BookletView | null;
    /** 旋鈕、刻度、字母盤、轉盤上面嘅碟（T-036） */
    dial: DialView;
    /** 唱片機入面嗰隻碟（播放狀態，有歌播緊或者暫停緊）；冇 = null */
    loadedAlbumId: string | null;
    /** 拎住另一隻碟：有歌載入，但旋鈕指住（或者鬆手停喺）另一隻碟（CR-005 第 18 版；畫面係 T-048） */
    holding: boolean;
    /** 唱臂淡出：有細唱片機（拎住另一隻碟）或者字母盤開住（B-086 ⑤ (ii)） */
    armHidden: boolean;
    /** 三粒細掣淡出：字母盤開住先淡出，鬆手就出返，拎住另一隻碟都一樣（B-086 ⑤ (i)） */
    buttonsHidden: boolean;
    /** 左上歌名嗰部分（音量條、歌名、心形、「第 nn 首」同時間）淡出，只留碟名同年份 */
    songHidden: boolean;
    /** 畫面上嘅碟轉緊：播緊呢隻碟、真係出緊聲，而且唔係揀緊碟、唔係拎住另一隻碟 */
    spinning: boolean;
    /** 右上角嘅細唱片機（載入嘅碟，T-048）；冇歌載入 = null */
    mini: MiniView | null;
    /** 碟名下面嘅歌單欄（純睇；字母盤開住或者未揀歌先有，B-086）；冇 = null */
    trackColumn: TrackColumnView | null;
    /** 主頁㩒碟面開弧線歌單（T-037、B-086 ②）：字母盤收埋就得，拎住另一隻碟都一樣；電視開住唔得 */
    canOpenList: boolean;
    /** 弧線歌單（T-037）；冇開 = null */
    list: ArcListView | null;
    /** 歌單開住時框入面嗰首（左上白字顯示）；冇 = null */
    listTrack: CatalogTrack | null;
    /**
     * 碟面上下撥（T-140；D162、D166 ⑤）：播緊或者暫停緊載入嘅碟、喺主頁（冇開歌單、字母盤、MV、歌書、冇拎住另一隻碟）。
     * 播完嗰 3 秒（D99）、載入失敗都冇
     */
    canSkip: boolean;
    /** 撥嘅預覽要嘅行（載入嘅碟，同弧線歌單一樣）同而家嗰首；撥唔到 = null */
    skip: SkipView | null;
}

export interface SkipView {
    rows: readonly TrackRow[];
    /** 而家嗰首喺 rows 第幾行 */
    index: number;
    accent: string;
    /** 隨機（T-141）：真正嘅播放次序（播過嘅、之後會播嘅）；預覽唔畫專輯隔籬。其他模式冇 */
    sequence?: PlaySequence;
}

/** 收藏（useFavourites）同擰緊旋鈕時留唔留 ♥ 格 */
export interface HomeFavourites {
    /** 收藏咗嘅歌 id（心形掣） */
    ids: ReadonlySet<string>;
    /** 擰緊旋鈕期間留住 ♥ 格（W-079：留住嘅空 ♥ 碟鬆手先收）；useHome 管 */
    keepHeart?: boolean;
}

/** 冇收藏（測試、未接 store） */
const NO_FAVOURITES: HomeFavourites = { ids: new Set() };

const loadedTrack = (album: CatalogAlbum | null, stage: StageState, playback: PlaybackState) =>
    isLoadedHere(stage, playback)
        ? (album?.tracks.find((track) => track.id === playback.trackId) ?? null)
        : null;

/** 封面用開 app 時揀中嗰張（CR-005 D56）；專輯色永遠跟第一張 */
const colours = (document: CatalogDocument, album: CatalogAlbum | null, covers: CoverVariants) => {
    const accent = album?.accent ?? NEUTRAL_ACCENT;
    const cover = album ? albumArt(album, coverVariantOf(covers, album.id)).cover : null;
    const coverUrl = cover ? mediaUrl(document.imageBase, cover) : null;
    return { accent, glow: discGlow(album?.id ?? null, accent), coverUrl };
};

/**
 * 揀碟相關嘅衍生值（Technical Spec「補充：第 18 版」；設計稿第 19 版 scene() 嘅 armFade、buttonsFade）：
 * `holding` = 載入嘅碟 ≠ 顯示嘅碟（主頁或者揀緊碟）。字母盤開住：唱臂、細掣淡出；拎住另一隻碟：唱臂淡出
 *（細唱片機有自己支唱臂），細掣照出。兩種情況歌名嗰部分都淡出，碟停轉
 */
const choosingView = (
    stage: StageState,
    playback: PlaybackState,
    pose: ArmPose,
    audible: boolean,
) => {
    const loadedAlbumId = loadedAlbumOf(playback);
    const holding = isHolding(stage, loadedAlbumId);
    const dialOpen = stage.scene === 'discChange';
    const armHidden = dialOpen || holding;
    return {
        loadedAlbumId,
        holding,
        armHidden,
        buttonsHidden: dialOpen,
        // 弧線歌單開住：左上係框入面嗰首（設計稿 songFade = list ? 1）
        songHidden: armHidden && stage.scene !== 'list',
        spinning: pose === 'playing' && !armHidden && audible,
    };
};

/** 全長知道未（音檔 metadata；續播記錄帶返嚟嘅都算，T-062）：要係正數先算 */
const knownLength = (durationSec: number | null): durationSec is number =>
    durationSec !== null && Number.isFinite(durationSec) && durationSec > 0;

/** 左上「第 nn 首 · 」後面嘅時間（D130）：已播 / 全長；全長未知只出已播 */
const elapsedText = (positionSec: number, durationSec: number | null) =>
    knownLength(durationSec)
        ? t('track.elapsedTotal', {
              elapsed: formatTime(positionSec),
              total: formatTime(durationSec),
          })
        : formatTime(positionSec);

/** 播放進度（0–1）同左上嘅時間；載入失敗時間嗰度變錯誤提示 */
const timing = ({ positionSec, durationSec }: PlaybackState, failed: boolean) => ({
    progress: knownLength(durationSec) ? Math.min(1, positionSec / durationSec) : 0,
    durationSec: knownLength(durationSec) ? durationSec : null,
    positionSec,
    timeText: failed ? t('track.failed') : elapsedText(positionSec, durationSec),
    failed,
});

/** 右上角細唱片機（拎住另一隻碟，T-048）、碟名下面嘅歌單欄（B-086） */
const heldParts = (
    document: CatalogDocument,
    stage: StageState,
    playback: PlaybackState,
    dial: DialView,
    holding: boolean,
) => ({
    mini: miniView(document, playback, dial.entries, holding),
    trackColumn: trackColumnView(document, stage, playback),
});

/** 有歌（歌書有內容）、有歌詞、有 MV；播放模式（模式掣） */
const songFlags = (track: CatalogTrack | null, mode: PlayMode) => ({
    hasSong: track !== null,
    hasLyrics: Boolean(track?.lyrics),
    hasMv: Boolean(track?.mv),
    mode,
});

/** 有歌、歌詞、MV、模式；歌單、歌書、電視開住未；歌書嘅內容 */
const overlayParts = (
    document: CatalogDocument,
    stage: StageState,
    track: CatalogTrack | null,
    mode: PlayMode,
) => ({
    ...songFlags(track, mode),
    ...openFlags(stage),
    booklet: bookletView(document, stage, track),
});

/** 歌單、歌書、電視開住未 */
const openFlags = (stage: StageState) => ({
    listOpen: stage.scene === 'list',
    bookletOpen: stage.overlay === 'booklet',
    mvOpen: stage.overlay === 'mv',
});

/** 弧線歌單：設計稿第 19 版 ACTIONS.list = 主頁（冇開歌單、電視、歌書、字母盤），拎住另一隻碟都得 */
const listParts = (document: CatalogDocument, album: CatalogAlbum | null, stage: StageState) => ({
    // 歌書、電視開住都唔得：碟面喺佢哋下面（T-072：㩒暗位 = 收返歌書）
    canOpenList: album !== null && stage.scene === 'home' && stage.overlay === null,
    list: listView(document, stage),
    listTrack:
        stage.scene === 'list'
            ? (album?.tracks.find((track) => track.id === stage.selectedTrackId) ?? null)
            : null,
});

const canSkipNow = (stage: StageState, playback: PlaybackState) =>
    (playback.status === 'playing' || playback.status === 'paused') &&
    stage.scene === 'home' &&
    stage.overlay === null &&
    isLoadedHere(stage, playback);

/** 碟面上下撥（T-140）：幾時有，同預覽要嘅行 */
const skipParts = (
    document: CatalogDocument,
    album: CatalogAlbum | null,
    state: { stage: StageState; playback: PlaybackState; sequence: PlaySequence | null },
) => {
    const { stage, playback, sequence } = state;
    const accent = album?.accent ?? NEUTRAL_ACCENT;
    const canSkip = canSkipNow(stage, playback);
    if (!canSkip || !playback.albumId) return { canSkip, skip: null };
    const rows = albumTracks(document, playback.albumId).map(trackRow);
    const index = rows.findIndex((row) => row.id === playback.trackId);
    const skip: SkipView = { rows, index, accent, ...(sequence ? { sequence } : {}) };
    return { canSkip, skip };
};

/**
 * 㩒唱片夾會播邊首嘅 id（同 useHome pressSpindle 一致）：歌單 = 框入面嗰首；播完（W-097）= 隻碟第一首播得嘅
 *（controller resume → firstTrack：隊列 = 碟嘅播得嘅歌，按碟嘅次序；Favourites 碟 = 收藏次序）；
 * 其他 = 打開歌單會揀中嗰首（未揀歌 = 第一首播得嘅；暫停 = 載入嗰首；listFocusTrackId）
 */
const spindleTrackId = (
    document: CatalogDocument,
    album: CatalogAlbum,
    stage: StageState,
    playback: PlaybackState,
): string | null => {
    if (stage.scene === 'list') return stage.selectedTrackId;
    if (isLoadedHere(stage, playback) && playback.status === 'ended') {
        return albumTracks(document, album.id).find(isPlayable)?.id ?? null;
    }
    return listFocusTrackId(document, stage, playback);
};

/** 㩒唱片夾會播邊首（B-088 ③；讀屏名）：播緊（㩒 = 暫停）唔講；要播得先講 */
const spindleTarget = (
    document: CatalogDocument,
    album: CatalogAlbum | null,
    stage: StageState,
    playback: PlaybackState,
): SpindleTarget | null => {
    if (!album || spindleMode(stage, playback) === 'playing') return null;
    const id = spindleTrackId(document, album, stage, playback);
    const track = albumTracks(document, album.id).find((candidate) => candidate.id === id);
    if (!track || !isPlayable(track)) return null;
    return { album: album.title, no: track.no, title: track.title };
};

/** 唱片夾嘅圖案，同「播緊」（唱片夾 = pause）；音量條播緊先跳，字母盤開住靜止（D129） */
const spindleParts = (
    document: CatalogDocument,
    album: CatalogAlbum | null,
    stage: StageState,
    playback: PlaybackState,
) => {
    const spindle = spindleMode(stage, playback);
    const playing = spindle === 'playing';
    const paused = playback.status === 'paused';
    const target = spindleTarget(document, album, stage, playback);
    const barsMoving = playing && stage.scene !== 'discChange';
    return { spindle, spindleTarget: target, playing, paused, barsMoving };
};

/**
 * 弧線歌單、碟面上下撥（T-140）同收藏：左上嗰首 = 歌單開住時框入面嗰首，否則播緊嗰首（T-070）
 */
const listAndFavourites = (
    document: CatalogDocument,
    album: CatalogAlbum | null,
    track: CatalogTrack | null,
    state: {
        stage: StageState;
        playback: PlaybackState;
        ids: ReadonlySet<string>;
        sequence: PlaySequence | null;
    },
) => {
    const lists = listParts(document, album, state.stage);
    return {
        ...lists,
        ...skipParts(document, album, state),
        ...favouriteParts(document, album, lists.listTrack ?? track, state.ids),
    };
};

export const homeView = (
    document: CatalogDocument,
    stage: StageState,
    playback: PlaybackState,
    covers: CoverVariants = NO_COVER_PICKS,
    mode: PlayMode = DEFAULT_PLAY_MODE,
    audible = true,
    favourites: HomeFavourites = NO_FAVOURITES,
    sequence: PlaySequence | null = null,
): HomeView => {
    const album = stage.viewAlbumId ? findAlbum(document, stage.viewAlbumId) : null;
    const track = loadedTrack(album, stage, playback);
    const pose = armPose(stage, playback);
    const dial = dialView(document, stage, covers, loadedAlbumOf(playback), favourites.keepHeart);
    const choosing = choosingView(stage, playback, pose, audible);
    const marks = { stage, playback, ids: favourites.ids };
    return {
        album,
        track,
        ...colours(document, album, covers),
        ...spindleParts(document, album, stage, playback),
        armPose: pose,
        ...timing(playback, track !== null && playback.status === 'error'),
        ...overlayParts(document, stage, track, mode),
        dial,
        ...choosing,
        ...heldParts(document, stage, playback, dial, choosing.holding),
        ...listAndFavourites(document, album, track, { ...marks, sequence }),
    };
};
